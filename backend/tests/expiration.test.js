import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Booking } from '../src/models/Booking.js';
import { Seat } from '../src/models/Seat.js';
import { releaseExpiredHoldsOnce } from '../src/workers/holdExpirationWorker.js';
import {
  clearTestDb,
  createEventWithSeats,
  createUserAndToken,
  setupTestEnv,
  teardownTestEnv,
} from './setup.js';

describe('Hold Expiration & Post-Expiry Checkout', () => {
  let app;

  beforeAll(async () => {
    app = await setupTestEnv();
  });

  beforeEach(async () => {
    await clearTestDb();
  });

  afterAll(async () => {
    await teardownTestEnv();
  });

  it('treats expired holds as AVAILABLE in availability endpoint even before worker runs, and rejects late checkout', async () => {
    const { token: adminToken } = await createUserAndToken({
      email: 'admin@example.com',
      role: 'admin',
    });
    const { token: user1Token } = await createUserAndToken({
      email: 'u1@example.com',
      role: 'user',
    });
    const { token: user2Token } = await createUserAndToken({
      email: 'u2@example.com',
      role: 'user',
    });

    const { event, seats } = await createEventWithSeats(adminToken);

    const holdRes = await request(app)
      .post('/api/bookings/hold')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ eventId: event._id, seatIds: [seats[0].seatId] });
    expect(holdRes.status).toBe(201);

    const { holdId } = holdRes.body.data;

    // Simulate 5-minute expiry in the past without running background worker yet
    const pastDate = new Date(Date.now() - 10000);
    await Seat.updateMany({ holdId }, { $set: { holdExpiresAt: pastDate } });
    await Booking.updateOne({ holdId }, { $set: { expiresAt: pastDate } });

    // Availability endpoint must independently treat expired hold as AVAILABLE
    const seatsRes = await request(app).get(`/api/events/${event._id}/seats`);
    const targetSeat = seatsRes.body.data.seats.find((s) => s.seatId === seats[0].seatId);
    expect(targetSeat.status).toBe('AVAILABLE');

    // Late checkout must be rejected
    const lateCheckout = await request(app)
      .post('/api/bookings/checkout')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        holdId,
        idempotencyKey: 'late-checkout-0001',
        demoPaymentMethod: 'CARD_SUCCESS',
      });
    expect(lateCheckout.status).toBe(409);
    expect(lateCheckout.body.code).toBe('HOLD_EXPIRED');

    // Another user can claim the expired seat directly
    const reHold = await request(app)
      .post('/api/bookings/hold')
      .set('Authorization', `Bearer ${user2Token}`)
      .send({ eventId: event._id, seatIds: [seats[0].seatId] });
    expect(reHold.status).toBe(201);
  });

  it('releases expired holds in background worker without touching SOLD seats', async () => {
    const { token: adminToken } = await createUserAndToken({
      email: 'admin@example.com',
      role: 'admin',
    });
    const { token: user1Token } = await createUserAndToken({
      email: 'u1@example.com',
      role: 'user',
    });

    const { event, seats } = await createEventWithSeats(adminToken);

    // Hold & purchase seat[0]
    const holdSold = await request(app)
      .post('/api/bookings/hold')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ eventId: event._id, seatIds: [seats[0].seatId] });
    await request(app)
      .post('/api/bookings/checkout')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        holdId: holdSold.body.data.holdId,
        idempotencyKey: 'sold-never-release-0001',
        demoPaymentMethod: 'CARD_SUCCESS',
      });

    // Hold seat[1] and expire it
    const holdExpire = await request(app)
      .post('/api/bookings/hold')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ eventId: event._id, seatIds: [seats[1].seatId] });
    const expiredHoldId = holdExpire.body.data.holdId;

    const pastDate = new Date(Date.now() - 10000);
    await Seat.updateMany({ holdId: expiredHoldId }, { $set: { holdExpiresAt: pastDate } });
    await Booking.updateOne({ holdId: expiredHoldId }, { $set: { expiresAt: pastDate } });

    const workerResult = await releaseExpiredHoldsOnce();
    expect(workerResult.releasedSeats).toBe(1);

    const dbSoldSeat = await Seat.findById(seats[0].seatId).lean();
    const dbReleasedSeat = await Seat.findById(seats[1].seatId).lean();
    const dbExpiredBooking = await Booking.findOne({ holdId: expiredHoldId }).lean();

    expect(dbSoldSeat.status).toBe('SOLD');
    expect(dbReleasedSeat.status).toBe('AVAILABLE');
    expect(dbReleasedSeat.holdId).toBeNull();
    expect(dbExpiredBooking.status).toBe('EXPIRED');
  });
});
