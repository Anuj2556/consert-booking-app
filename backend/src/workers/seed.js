import bcrypt from 'bcrypt';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { Event, EVENT_BOOKING_STATUS } from '../models/Event.js';
import { Seat } from '../models/Seat.js';
import { User } from '../models/User.js';
import { seatRepository } from '../repositories/seatRepository.js';
import { buildSeatDocuments } from '../utils/seatGenerator.js';
import { logger } from '../utils/logger.js';

const DEMO_SECTIONS = [
  { name: 'VIP Pit', rows: 20, seatsPerRow: 100, price: 350 },      // 2,000 seats
  { name: 'Floor Gold', rows: 50, seatsPerRow: 160, price: 220 },   // 8,000 seats
  { name: 'Lower Bowl', rows: 80, seatsPerRow: 250, price: 140 },   // 20,000 seats
  { name: 'Upper Deck', rows: 80, seatsPerRow: 250, price: 75 },    // 20,000 seats
]; // Total: 50,000 seats

async function ensureDemoUsers() {
  const adminEmail = 'admin@concertapp.local';
  const userEmail = 'fan@concertapp.local';

  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      name: 'Concert Admin',
      email: adminEmail,
      passwordHash: await bcrypt.hash('AdminPass123!', 12),
      role: 'admin',
    });
    logger.info('Seeded admin user', { email: adminEmail });
  }

  let user = await User.findOne({ email: userEmail });
  if (!user) {
    user = await User.create({
      name: 'Demo Fan',
      email: userEmail,
      passwordHash: await bcrypt.hash('UserPass123!', 12),
      role: 'user',
    });
    logger.info('Seeded demo user', { email: userEmail });
  }

  return { admin, user };
}

async function seedConcert50k() {
  const title = 'Neon Horizon World Tour 2026';
  const existing = await Event.findOne({ title });
  if (existing && existing.totalSeats >= 50000) {
    logger.info('50,000-seat demo concert already exists', {
      eventId: existing._id.toString(),
      totalSeats: existing.totalSeats,
    });
    return existing;
  }

  const event =
    existing ||
    (await Event.create({
      title,
      description:
        'Stadium-scale live concert experience featuring full 360-degree stage production and 50,000 reserved seats.',
      venue: 'Apex National Stadium',
      city: 'Mumbai',
      eventDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      bookingStatus: EVENT_BOOKING_STATUS.OPEN,
      totalSeats: 0,
    }));

  const existingCount = await Seat.countDocuments({ eventId: event._id });
  if (existingCount >= 50000) {
    if (event.totalSeats !== existingCount) {
      event.totalSeats = existingCount;
      await event.save();
    }
    logger.info('50,000-seat demo concert already populated', {
      eventId: event._id.toString(),
      totalSeats: existingCount,
    });
    return event;
  }

  const start = Date.now();
  const seatDocs = buildSeatDocuments(event._id, DEMO_SECTIONS);
  await seatRepository.bulkInsertSeats(seatDocs, { ignoreDuplicates: existingCount > 0 });

  const finalSeatCount = await Seat.countDocuments({ eventId: event._id });
  event.totalSeats = finalSeatCount;
  await event.save();

  logger.info('Seeded 50,000-seat concert successfully', {
    eventId: event._id.toString(),
    insertedSeats: finalSeatCount,
    durationMs: Date.now() - start,
  });

  return event;
}

async function main() {
  try {
    await connectDatabase();
    await ensureDemoUsers();
    await seedConcert50k();
  } catch (err) {
    logger.error('Seed script failed', { error: err.message });
    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
}

main();
