import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  clearTestDb,
  createEventWithSeats,
  createUserAndToken,
  setupTestEnv,
  teardownTestEnv,
} from './setup.js';

describe('Admin Functionality', () => {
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

  it('creates event, updates event, bulk-generates seats, and returns statistics', async () => {
    const { token: adminToken } = await createUserAndToken({
      email: 'admin@example.com',
      role: 'admin',
    });
    const { token: userToken } = await createUserAndToken({
      email: 'buyer@example.com',
      role: 'user',
    });

    const { event, seats } = await createEventWithSeats(adminToken, {
      title: 'Symphony Live',
      sections: [
        { name: 'VIP', rows: 2, seatsPerRow: 5, price: 300 },
        { name: 'GA', rows: 2, seatsPerRow: 10, price: 100 },
      ],
    });

    expect(seats).toHaveLength(30);

    const updateRes = await request(app)
      .put(`/api/admin/events/${event._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ city: 'Mumbai' });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.event.city).toBe('Mumbai');

    const holdRes = await request(app)
      .post('/api/bookings/hold')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        eventId: event._id,
        seatIds: [seats[0].seatId, seats[1].seatId],
      });
    expect(holdRes.status).toBe(201);

    const checkoutRes = await request(app)
      .post('/api/bookings/checkout')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        holdId: holdRes.body.data.holdId,
        idempotencyKey: 'admin-stats-test-key-1',
        demoPaymentMethod: 'CARD_SUCCESS',
      });
    expect(checkoutRes.status).toBe(200);

    const statsRes = await request(app)
      .get(`/api/admin/events/${event._id}/statistics`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(statsRes.status).toBe(200);
    expect(statsRes.body.data.seats.totalSeats).toBe(30);
    expect(statsRes.body.data.seats.soldSeats).toBe(2);
    expect(statsRes.body.data.seats.availableSeats).toBe(28);
    expect(statsRes.body.data.bookings.confirmedBookings).toBe(1);
    expect(statsRes.body.data.bookings.totalConfirmedRevenue).toBeGreaterThan(0);

    const bookingsRes = await request(app)
      .get('/api/admin/bookings')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(bookingsRes.status).toBe(200);
    expect(bookingsRes.body.data.items).toHaveLength(1);
  });
});
