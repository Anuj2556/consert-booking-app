import http from 'node:http';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { initSocketServer, publishSeatStatusUpdate } from '../src/sockets/seatSocket.js';
import { buildSeatDocuments } from '../src/utils/seatGenerator.js';
import { seatRepository } from '../src/repositories/seatRepository.js';
import {
  clearTestDb,
  createEventWithSeats,
  createUserAndToken,
  setupTestEnv,
  teardownTestEnv,
} from './setup.js';

describe('Socket.IO, Payment Failure Policy, Ownership & 50k Seat Generation', () => {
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

  it('retains hold on simulated CARD_DECLINED so user can retry checkout before expiry', async () => {
    const { token: adminToken } = await createUserAndToken({
      email: 'admin@example.com',
      role: 'admin',
    });
    const { token: userToken } = await createUserAndToken({
      email: 'fan@example.com',
      role: 'user',
    });

    const { event, seats } = await createEventWithSeats(adminToken);

    const holdRes = await request(app)
      .post('/api/bookings/hold')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ eventId: event._id, seatIds: [seats[0].seatId] });

    const { holdId } = holdRes.body.data;

    // First attempt: declined
    const failRes = await request(app)
      .post('/api/bookings/checkout')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        holdId,
        idempotencyKey: 'declined-attempt-1',
        demoPaymentMethod: 'CARD_DECLINED',
      });
    expect(failRes.status).toBe(402);
    expect(failRes.body.code).toBe('PAYMENT_DECLINED');

    // Retry with valid payment method succeeds
    const successRes = await request(app)
      .post('/api/bookings/checkout')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        holdId,
        idempotencyKey: 'valid-retry-attempt-2',
        demoPaymentMethod: 'WALLET_SUCCESS',
      });
    expect(successRes.status).toBe(200);
    expect(successRes.body.data.booking.status).toBe('CONFIRMED');
  });

  it('enforces booking ownership on GET /api/bookings/:bookingId while allowing admins', async () => {
    const { token: adminToken } = await createUserAndToken({
      email: 'admin@example.com',
      role: 'admin',
    });
    const { token: ownerToken } = await createUserAndToken({
      email: 'owner@example.com',
      role: 'user',
    });
    const { token: otherToken } = await createUserAndToken({
      email: 'other@example.com',
      role: 'user',
    });

    const { event, seats } = await createEventWithSeats(adminToken);

    const holdRes = await request(app)
      .post('/api/bookings/hold')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ eventId: event._id, seatIds: [seats[0].seatId] });
    const bookingId = holdRes.body.data.bookingId;

    const otherRes = await request(app)
      .get(`/api/bookings/${bookingId}`)
      .set('Authorization', `Bearer ${otherToken}`);
    expect(otherRes.status).toBe(403);

    const adminRes = await request(app)
      .get(`/api/bookings/${bookingId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminRes.status).toBe(200);
    expect(adminRes.body.data.booking._id).toBe(bookingId);
  });

  it('emits sanitized seat updates to the scoped Socket.IO event room without sensitive fields', async () => {
    const httpServer = http.createServer(app);
    const io = initSocketServer(httpServer);

    const emitSpy = vi.fn();
    const toSpy = vi.spyOn(io, 'to').mockReturnValue({ emit: emitSpy });

    const eventId = '665f1a2b3c4d5e6f7a8b9c0d';
    await publishSeatStatusUpdate({
      eventId,
      eventType: 'SEATS_HELD',
      seats: [
        {
          seatId: '665f1a2b3c4d5e6f7a8b9c11',
          section: 'VIP',
          row: 'A',
          seatNumber: 1,
          status: 'HELD',
          holdExpiresAt: '2026-12-18T12:35:00.000Z',
          heldBy: 'should-not-leak',
          holdId: 'should-not-leak',
        },
      ],
    });

    expect(toSpy).toHaveBeenCalledWith(`event:${eventId}`);
    expect(emitSpy).toHaveBeenCalledTimes(1);
    const [eventName, payload] = emitSpy.mock.calls[0];
    expect(eventName).toBe('seats:updated');
    expect(payload.seats[0].heldBy).toBeUndefined();
    expect(payload.seats[0].holdId).toBeUndefined();
    expect(payload.seats[0].status).toBe('HELD');

    toSpy.mockRestore();
    io.close();
  });

  it('efficiently bulk-generates 50,000 seats using bulkWrite', async () => {
    const { token: adminToken } = await createUserAndToken({
      email: 'admin@example.com',
      role: 'admin',
    });

    const eventRes = await request(app)
      .post('/api/admin/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: '50k Mega Concert',
        description: 'Stadium scale concert test',
        venue: 'Mega Stadium',
        city: 'Mumbai',
        eventDate: new Date(Date.now() + 86400000 * 30).toISOString(),
      });
    const eventId = eventRes.body.data.event._id;

    const docs = buildSeatDocuments(eventId, [
      { name: 'VIP', rows: 20, seatsPerRow: 100, price: 350 },
      { name: 'Floor', rows: 50, seatsPerRow: 160, price: 220 },
      { name: 'Bowl', rows: 80, seatsPerRow: 250, price: 140 },
      { name: 'Upper', rows: 80, seatsPerRow: 250, price: 75 },
    ]);
    expect(docs).toHaveLength(50000);

    const inserted = await seatRepository.bulkInsertSeats(docs);
    expect(inserted).toBe(50000);

    const seatsPage = await request(app).get(`/api/events/${eventId}/seats?page=1&limit=100`);
    expect(seatsPage.status).toBe(200);
    expect(seatsPage.body.data.pagination.total).toBe(50000);
    expect(seatsPage.body.data.seats).toHaveLength(100);
  });
});
