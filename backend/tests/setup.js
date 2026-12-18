import bcrypt from 'bcrypt';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { signAccessToken } from '../src/middleware/authMiddleware.js';
import { Booking } from '../src/models/Booking.js';
import { Event } from '../src/models/Event.js';
import { Seat } from '../src/models/Seat.js';
import { User } from '../src/models/User.js';

let replSet;
let app;

export async function setupTestEnv() {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test-jwt-secret-key-at-least-32-chars';

  replSet = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: 'wiredTiger' },
    instanceOpts: [{ launchTimeout: 30000 }],
  });

  await connectDatabase(replSet.getUri());
  await Promise.all([
    User.syncIndexes(),
    Event.syncIndexes(),
    Seat.syncIndexes(),
    Booking.syncIndexes(),
  ]);

  app = createApp();
  return app;
}

export async function clearTestDb() {
  const collections = mongoose.connection.collections;
  await Promise.all(Object.values(collections).map((c) => c.deleteMany({})));
}

export async function teardownTestEnv() {
  await disconnectDatabase();
  if (replSet) {
    await replSet.stop();
  }
}

export function getTestApp() {
  return app;
}

export async function createUserAndToken({
  name = 'Test User',
  email = 'user@example.com',
  password = 'Password123!',
  role = 'user',
} = {}) {
  const passwordHash = await bcrypt.hash(password, 4);
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    passwordHash,
    role,
  });
  const token = signAccessToken(user);
  return { user: user.toJSON(), token };
}

export async function createEventWithSeats(
  adminToken,
  {
    title = 'Test Concert',
    sections = [{ name: 'VIP', rows: 1, seatsPerRow: 5, price: 150 }],
    bookingStatus = 'OPEN',
  } = {},
) {
  const eventRes = await request(app)
    .post('/api/admin/events')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      title,
      description: 'Live concert event for integration testing',
      venue: 'Test Arena',
      city: 'Bengaluru',
      eventDate: new Date(Date.now() + 86400000 * 7).toISOString(),
      bookingStatus,
    });

  const event = eventRes.body.data.event;

  await request(app)
    .post(`/api/admin/events/${event._id}/generate-seats`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ sections });

  const seatsRes = await request(app).get(`/api/events/${event._id}/seats`);
  return {
    event,
    seats: seatsRes.body.data.seats,
  };
}
