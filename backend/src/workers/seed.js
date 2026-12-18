import bcrypt from 'bcrypt';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { Event, EVENT_BOOKING_STATUS } from '../models/Event.js';
import { Seat } from '../models/Seat.js';
import { User } from '../models/User.js';
import { seatRepository } from '../repositories/seatRepository.js';
import { buildSeatDocuments } from '../utils/seatGenerator.js';
import { logger } from '../utils/logger.js';

const DEMO_SECTIONS_50K = [
  { name: 'VIP Pit', rows: 20, seatsPerRow: 100, price: 350 },
  { name: 'Floor Gold', rows: 50, seatsPerRow: 160, price: 220 },
  { name: 'Lower Bowl', rows: 80, seatsPerRow: 250, price: 140 },
  { name: 'Upper Deck', rows: 80, seatsPerRow: 250, price: 75 },
];

const ADDITIONAL_CONCERTS = [
  {
    title: 'Solaris: After Hours Live',
    artist: 'Kaelen Vance',
    category: 'pop',
    venue: 'Jawaharlal Nehru Stadium',
    city: 'New Delhi',
    daysFromNow: 45,
    doorsOpen: '18:00 IST',
    duration: '2h 45m',
    featured: true,
    startingPrice: 2500,
    badge: 'Selling Fast',
    posterUrl:
      'https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?auto=format&fit=crop&w=1600&q=80',
    description:
      'Multi-platinum pop sensation Kaelen Vance brings the Solaris arena production to New Delhi with a full live brass ensemble and choreographed stage monoliths.',
    sections: [
      { name: 'VIP Front Stage', rows: 4, seatsPerRow: 25, price: 14000 },
      { name: 'Premium Club', rows: 8, seatsPerRow: 25, price: 8500 },
      { name: 'Gold Mezzanine', rows: 8, seatsPerRow: 25, price: 5000 },
      { name: 'General Bowl', rows: 10, seatsPerRow: 30, price: 2500 },
    ],
  },
  {
    title: 'Midnight Frequencies Arena Tour',
    artist: 'The Velvet Static',
    category: 'rock',
    venue: 'Bengaluru International Arena',
    city: 'Bengaluru',
    daysFromNow: 60,
    doorsOpen: '17:30 IST',
    duration: '2h 50m',
    featured: true,
    startingPrice: 1800,
    badge: 'Final Tour Leg',
    posterUrl:
      'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=1600&q=80',
    description:
      'Raw analog guitars, towering Marshall stacks, and classic stadium anthems performed live in an electrifying one-night-only arena stop.',
    sections: [
      { name: 'VIP Pit Access', rows: 4, seatsPerRow: 20, price: 9500 },
      { name: 'Premium Lower', rows: 6, seatsPerRow: 25, price: 6000 },
      { name: 'Gold Tier', rows: 8, seatsPerRow: 25, price: 3500 },
      { name: 'General Stand', rows: 8, seatsPerRow: 30, price: 1800 },
    ],
  },
  {
    title: 'Monolith & Strings — Live Orchestra',
    artist: 'Rohan Sen Ensemble',
    category: 'orchestral',
    venue: 'NMACC Grand Theatre',
    city: 'Mumbai',
    daysFromNow: 75,
    doorsOpen: '18:30 IST',
    duration: '2h 15m',
    featured: false,
    startingPrice: 3200,
    badge: 'Acoustic Excellence',
    posterUrl:
      'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1600&q=80',
    description:
      'A 68-piece contemporary symphony orchestra performing reimagined cinematic scores and electronic suites in an acoustically engineered theatre.',
    sections: [
      { name: 'VIP Box', rows: 4, seatsPerRow: 15, price: 11000 },
      { name: 'Premium Orchestra', rows: 6, seatsPerRow: 20, price: 7200 },
      { name: 'Gold Dress Circle', rows: 6, seatsPerRow: 20, price: 4800 },
      { name: 'General Balcony', rows: 6, seatsPerRow: 25, price: 3200 },
    ],
  },
  {
    title: 'Concrete Dreams Tour',
    artist: 'KRS & Nova',
    category: 'hiphop',
    venue: 'Gachibowli Indoor Stadium',
    city: 'Hyderabad',
    daysFromNow: 90,
    doorsOpen: '18:30 IST',
    duration: '2h 30m',
    featured: false,
    startingPrice: 1500,
    badge: 'New Date Added',
    posterUrl:
      'https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=1600&q=80',
    description:
      'High-octane lyricism, live sub-bass percussionists, and massive LED visual storytelling across a custom multi-level stage.',
    sections: [
      { name: 'VIP Front Rail', rows: 4, seatsPerRow: 20, price: 8000 },
      { name: 'Premium Arena', rows: 6, seatsPerRow: 25, price: 4900 },
      { name: 'Gold Bowl', rows: 6, seatsPerRow: 25, price: 2900 },
      { name: 'General Upper', rows: 8, seatsPerRow: 25, price: 1500 },
    ],
  },
  {
    title: 'Glass Horizon Acoustic & Synth',
    artist: 'Mira Sol',
    category: 'indie',
    venue: 'Mahalaxmi Amphitheatre',
    city: 'Pune',
    daysFromNow: 105,
    doorsOpen: '17:00 IST',
    duration: '2h 10m',
    featured: false,
    startingPrice: 1600,
    badge: 'Open-Air Sunset Set',
    posterUrl:
      'https://images.unsplash.com/photo-1429962714451-bb934ecdc4ec?auto=format&fit=crop&w=1600&q=80',
    description:
      'An intimate twilight amphitheatre concert pairing warm analog synthesizers with string quartets under the open sky.',
    sections: [
      { name: 'VIP Lounge Deck', rows: 4, seatsPerRow: 20, price: 7500 },
      { name: 'Premium Lawn Terrace', rows: 5, seatsPerRow: 20, price: 4500 },
      { name: 'Gold Amphitheatre', rows: 5, seatsPerRow: 25, price: 2800 },
      { name: 'General Crest', rows: 6, seatsPerRow: 25, price: 1600 },
    ],
  },
];

async function ensureUser({ name, email, password, role }) {
  const existing = await User.findOne({ email });
  if (existing) return existing;

  const created = await User.create({
    name,
    email,
    passwordHash: await bcrypt.hash(password, 12),
    role,
  });
  logger.info('Seeded user', { email, role });
  return created;
}

async function ensureDemoUsers() {
  await ensureUser({
    name: 'Concert Admin',
    email: 'admin@concertapp.local',
    password: 'AdminPass123!',
    role: 'admin',
  });
  await ensureUser({
    name: 'Demo Fan',
    email: 'fan@concertapp.local',
    password: 'UserPass123!',
    role: 'user',
  });
  await ensureUser({
    name: 'Riya Kapoor (Admin)',
    email: 'admin@venuora.demo',
    password: 'demo1234',
    role: 'admin',
  });
  await ensureUser({
    name: 'Aarav Mehta',
    email: 'fan@venuora.demo',
    password: 'demo1234',
    role: 'user',
  });
}

async function seedConcert50k() {
  const title = 'Neon Horizon World Tour 2026';
  const metadata = {
    artist: 'Aether & The Echoes',
    category: 'electronic',
    startingPrice: 75,
    badge: '50,000-Seat Stadium Show',
    featured: true,
    doorsOpen: '17:30 IST',
    duration: '3h 15m',
    posterUrl:
      'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1600&q=80',
  };

  let event = await Event.findOne({ title });
  if (!event) {
    event = await Event.create({
      title,
      description:
        'Stadium-scale live concert experience featuring full 360-degree stage production and 50,000 reserved seats.',
      venue: 'Apex National Stadium',
      city: 'Mumbai',
      eventDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      bookingStatus: EVENT_BOOKING_STATUS.OPEN,
      totalSeats: 0,
      ...metadata,
    });
  } else {
    Object.assign(event, metadata);
    await event.save();
  }

  const existingCount = await Seat.countDocuments({ eventId: event._id });
  if (existingCount >= 50000) {
    if (event.totalSeats !== existingCount) {
      event.totalSeats = existingCount;
      await event.save();
    }
    logger.info('50,000-seat demo concert ready', {
      eventId: event._id.toString(),
      totalSeats: existingCount,
    });
    return event;
  }

  const start = Date.now();
  const seatDocs = buildSeatDocuments(event._id, DEMO_SECTIONS_50K);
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

async function seedAdditionalConcerts() {
  for (const concert of ADDITIONAL_CONCERTS) {
    let event = await Event.findOne({ title: concert.title });
    const targetSeatsCount = concert.sections.reduce(
      (sum, sec) => sum + sec.rows * sec.seatsPerRow,
      0,
    );

    if (!event) {
      event = await Event.create({
        title: concert.title,
        description: concert.description,
        venue: concert.venue,
        city: concert.city,
        eventDate: new Date(Date.now() + concert.daysFromNow * 24 * 60 * 60 * 1000),
        bookingStatus: EVENT_BOOKING_STATUS.OPEN,
        totalSeats: 0,
        artist: concert.artist,
        category: concert.category,
        startingPrice: concert.startingPrice,
        posterUrl: concert.posterUrl,
        badge: concert.badge,
        featured: concert.featured,
        doorsOpen: concert.doorsOpen,
        duration: concert.duration,
      });
    }

    const existingCount = await Seat.countDocuments({ eventId: event._id });
    if (existingCount >= targetSeatsCount) {
      logger.info('Additional concert already seeded', {
        title: event.title,
        totalSeats: existingCount,
      });
      continue;
    }

    const docs = buildSeatDocuments(event._id, concert.sections);
    await seatRepository.bulkInsertSeats(docs, { ignoreDuplicates: existingCount > 0 });

    const finalCount = await Seat.countDocuments({ eventId: event._id });
    event.totalSeats = finalCount;
    await event.save();

    logger.info('Seeded additional concert', {
      eventId: event._id.toString(),
      title: event.title,
      totalSeats: finalCount,
    });
  }
}

async function main() {
  try {
    await connectDatabase();
    await ensureDemoUsers();
    await seedConcert50k();
    await seedAdditionalConcerts();
  } catch (err) {
    logger.error('Seed script failed', { error: err.message });
    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
}

main();
