import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Booking } from '../src/models/Booking.js';
import { Seat } from '../src/models/Seat.js';
import {
  clearTestDb,
  createEventWithSeats,
  createUserAndToken,
  setupTestEnv,
  teardownTestEnv,
} from './setup.js';

describe('Concurrency & Race Condition Safety', () => {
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

  it('allows only one winner when two simultaneous users race for the exact same seat', async () => {
    const { token: adminToken } = await createUserAndToken({
      email: 'admin@example.com',
      role: 'admin',
    });
    const { user: user1, token: token1 } = await createUserAndToken({
      email: 'racer1@example.com',
      role: 'user',
    });
    const { user: user2, token: token2 } = await createUserAndToken({
      email: 'racer2@example.com',
      role: 'user',
    });

    const { event, seats } = await createEventWithSeats(adminToken);
    const contestedSeatId = seats[0].seatId;

    const [res1, res2] = await Promise.all([
      request(app)
        .post('/api/bookings/hold')
        .set('Authorization', `Bearer ${token1}`)
        .send({ eventId: event._id, seatIds: [contestedSeatId] }),
      request(app)
        .post('/api/bookings/hold')
        .set('Authorization', `Bearer ${token2}`)
        .send({ eventId: event._id, seatIds: [contestedSeatId] }),
    ]);

    const statuses = [res1.status, res2.status].sort();
    expect(statuses).toEqual([201, 409]);

    const winnerToken = res1.status === 201 ? token1 : token2;
    const winnerId = res1.status === 201 ? user1._id : user2._id;
    const loserToken = res1.status === 201 ? token2 : token1;
    const winningHoldId = res1.status === 201 ? res1.body.data.holdId : res2.body.data.holdId;

    const dbSeat = await Seat.findById(contestedSeatId).lean();
    expect(dbSeat.status).toBe('HELD');
    expect(dbSeat.heldBy.toString()).toBe(winnerId.toString());

    // Loser cannot checkout the winner's holdId either
    const stealCheckout = await request(app)
      .post('/api/bookings/checkout')
      .set('Authorization', `Bearer ${loserToken}`)
      .send({
        holdId: winningHoldId,
        idempotencyKey: 'steal-attempt-0001',
        demoPaymentMethod: 'CARD_SUCCESS',
      });
    expect(stealCheckout.status).toBe(403);

    // Winner purchases the seat cleanly
    const winCheckout = await request(app)
      .post('/api/bookings/checkout')
      .set('Authorization', `Bearer ${winnerToken}`)
      .send({
        holdId: winningHoldId,
        idempotencyKey: 'winner-checkout-0001',
        demoPaymentMethod: 'CARD_SUCCESS',
      });
    expect(winCheckout.status).toBe(200);

    const confirmedCount = await Booking.countDocuments({
      'seats.seatId': contestedSeatId,
      status: 'CONFIRMED',
    });
    expect(confirmedCount).toBe(1);
  });

  it('prevents two simultaneous checkout requests with different idempotency keys from double-confirming', async () => {
    const { token: adminToken } = await createUserAndToken({
      email: 'admin@example.com',
      role: 'admin',
    });
    const { token: userToken } = await createUserAndToken({
      email: 'buyer@example.com',
      role: 'user',
    });

    const { event, seats } = await createEventWithSeats(adminToken);

    const holdRes = await request(app)
      .post('/api/bookings/hold')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ eventId: event._id, seatIds: [seats[0].seatId] });
    const holdId = holdRes.body.data.holdId;

    const [c1, c2] = await Promise.all([
      request(app)
        .post('/api/bookings/checkout')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          holdId,
          idempotencyKey: 'concurrent-checkout-a',
          demoPaymentMethod: 'CARD_SUCCESS',
        }),
      request(app)
        .post('/api/bookings/checkout')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          holdId,
          idempotencyKey: 'concurrent-checkout-b',
          demoPaymentMethod: 'CARD_SUCCESS',
        }),
    ]);

    const statuses = [c1.status, c2.status].sort();
    expect(statuses).toEqual([200, 409]);

    const confirmedBookings = await Booking.countDocuments({ holdId, status: 'CONFIRMED' });
    expect(confirmedBookings).toBe(1);
  });
});
