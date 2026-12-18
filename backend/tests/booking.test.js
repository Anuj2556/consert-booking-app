import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  clearTestDb,
  createEventWithSeats,
  createUserAndToken,
  setupTestEnv,
  teardownTestEnv,
} from './setup.js';

describe('Core Booking & Checkout Flow', () => {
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

  it('holds seats, calculates server-side total, checks out, and handles idempotent duplicate checkout', async () => {
    const { token: adminToken } = await createUserAndToken({
      email: 'admin@example.com',
      role: 'admin',
    });
    const { token: userToken } = await createUserAndToken({
      email: 'fan@example.com',
      role: 'user',
    });

    const { event, seats } = await createEventWithSeats(adminToken, {
      sections: [{ name: 'Floor', rows: 1, seatsPerRow: 6, price: 200 }],
    });

    const targetIds = [seats[0].seatId, seats[1].seatId];
    const holdRes = await request(app)
      .post('/api/bookings/hold')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ eventId: event._id, seatIds: targetIds });

    expect(holdRes.status).toBe(201);
    expect(holdRes.body.data.holdId).toMatch(/^hold_/);
    expect(holdRes.body.data.totalAmount).toBe(400);
    expect(holdRes.body.data.seats).toHaveLength(2);

    const idemKey = 'idem-checkout-key-0001';
    const checkout1 = await request(app)
      .post('/api/bookings/checkout')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        holdId: holdRes.body.data.holdId,
        idempotencyKey: idemKey,
        demoPaymentMethod: 'CARD_SUCCESS',
      });

    expect(checkout1.status).toBe(200);
    expect(checkout1.body.data.booking.status).toBe('CONFIRMED');
    expect(checkout1.body.data.booking.totalAmount).toBe(400);
    const paymentRef = checkout1.body.data.booking.paymentReference;
    expect(paymentRef).toMatch(/^DEMO-PAY-/);

    // Duplicate checkout with same idempotencyKey returns original booking without double-charging
    const checkout2 = await request(app)
      .post('/api/bookings/checkout')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        holdId: holdRes.body.data.holdId,
        idempotencyKey: idemKey,
        demoPaymentMethod: 'CARD_SUCCESS',
      });

    expect(checkout2.status).toBe(200);
    expect(checkout2.body.data.idempotentReplay).toBe(true);
    expect(checkout2.body.data.booking.paymentReference).toBe(paymentRef);

    // My bookings & single booking ownership
    const myBookings = await request(app)
      .get('/api/bookings/my-bookings')
      .set('Authorization', `Bearer ${userToken}`);
    expect(myBookings.status).toBe(200);
    expect(myBookings.body.data.items).toHaveLength(1);

    const bookingId = checkout1.body.data.booking._id;
    const single = await request(app)
      .get(`/api/bookings/${bookingId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(single.status).toBe(200);
    expect(single.body.data.booking._id).toBe(bookingId);
  });

  it('rejects holding already-held seats and sold seats', async () => {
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

    const hold1 = await request(app)
      .post('/api/bookings/hold')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ eventId: event._id, seatIds: [seats[0].seatId] });
    expect(hold1.status).toBe(201);

    // User 2 cannot hold already-held seat
    const hold2 = await request(app)
      .post('/api/bookings/hold')
      .set('Authorization', `Bearer ${user2Token}`)
      .send({ eventId: event._id, seatIds: [seats[0].seatId] });
    expect(hold2.status).toBe(409);
    expect(hold2.body.code).toBe('SEATS_UNAVAILABLE');

    // User 1 purchases the seat
    const checkout = await request(app)
      .post('/api/bookings/checkout')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        holdId: hold1.body.data.holdId,
        idempotencyKey: 'sold-seat-check-0001',
        demoPaymentMethod: 'UPI_SUCCESS',
      });
    expect(checkout.status).toBe(200);

    // User 2 cannot hold sold seat
    const holdSold = await request(app)
      .post('/api/bookings/hold')
      .set('Authorization', `Bearer ${user2Token}`)
      .send({ eventId: event._id, seatIds: [seats[0].seatId] });
    expect(holdSold.status).toBe(409);
    expect(holdSold.body.code).toBe('SEATS_UNAVAILABLE');
  });

  it('performs atomic multi-seat rollback when one requested seat is unavailable', async () => {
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

    // User 1 holds seat[1]
    await request(app)
      .post('/api/bookings/hold')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ eventId: event._id, seatIds: [seats[1].seatId] });

    // User 2 requests [seat[0], seat[1], seat[2]] — seat[1] is unavailable so NONE must be held
    const failedHold = await request(app)
      .post('/api/bookings/hold')
      .set('Authorization', `Bearer ${user2Token}`)
      .send({
        eventId: event._id,
        seatIds: [seats[0].seatId, seats[1].seatId, seats[2].seatId],
      });

    expect(failedHold.status).toBe(409);

    // Verify seat[0] and seat[2] remain AVAILABLE
    const seatMap = await request(app).get(`/api/events/${event._id}/seats`);
    const s0 = seatMap.body.data.seats.find((s) => s.seatId === seats[0].seatId);
    const s2 = seatMap.body.data.seats.find((s) => s.seatId === seats[2].seatId);
    expect(s0.status).toBe('AVAILABLE');
    expect(s2.status).toBe('AVAILABLE');
  });
});
