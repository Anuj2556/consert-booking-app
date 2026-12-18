import { SEAT_STATUS } from '../utils/constants';

export const DEMO_USERS = [
  {
    id: 'usr-demo-fan',
    fullName: 'Aarav Mehta',
    email: 'fan@venuora.demo',
    role: 'user',
  },
  {
    id: 'usr-demo-admin',
    fullName: 'Riya Kapoor (Admin)',
    email: 'admin@venuora.demo',
    role: 'admin',
  },
];

export const POPULAR_ARTISTS = [
  {
    id: 'art-1',
    name: 'Aether & The Echoes',
    genre: 'Electronic & Synth',
    monthlyListeners: '14.2M',
    upcomingShows: 4,
    image:
      'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'art-2',
    name: 'Kaelen Vance',
    genre: 'Pop & Stadium',
    monthlyListeners: '21.8M',
    upcomingShows: 3,
    image:
      'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'art-3',
    name: 'The Velvet Static',
    genre: 'Arena Rock',
    monthlyListeners: '9.6M',
    upcomingShows: 5,
    image:
      'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'art-4',
    name: 'Mira Sol',
    genre: 'Indie & Alternative',
    monthlyListeners: '6.4M',
    upcomingShows: 2,
    image:
      'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=800&q=80',
  },
];

export const INITIAL_DEMO_EVENTS = [
  {
    id: 'evt-aurora-2026',
    title: 'Aurora Echoes — World Stadium Tour 2026',
    artist: 'Aether & The Echoes',
    category: 'electronic',
    venue: 'DY Patil Stadium',
    city: 'Mumbai',
    date: '2027-02-14T19:30:00+05:30',
    doorsOpen: '17:30 IST',
    duration: '3h 15m',
    featured: true,
    startingPrice: 2200,
    totalCapacity: 50000,
    badge: '50,000-Seat Stadium Show',
    posterUrl:
      'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1600&q=80',
    description:
      'Experience a monumental 360-degree kinetic stage production with synchronized laser arrays, spatial Dolby Atmos stadium sound, and an unforgettable three-hour set spanning four albums.',
    sections: [
      { id: 'VIP', name: 'VIP Floor Pit', price: 12500, rows: 25, seatsPerRow: 80, tierOrder: 1 },
      { id: 'Premium', name: 'Premium Lower Bowl', price: 7500, rows: 40, seatsPerRow: 200, tierOrder: 2 },
      { id: 'Gold', name: 'Gold Mid Tier', price: 4500, rows: 50, seatsPerRow: 300, tierOrder: 3 },
      { id: 'General', name: 'General Grandstand', price: 2200, rows: 50, seatsPerRow: 500, tierOrder: 4 },
    ],
  },
  {
    id: 'evt-solaris-2026',
    title: 'Solaris: After Hours Live',
    artist: 'Kaelen Vance',
    category: 'pop',
    venue: 'Jawaharlal Nehru Stadium',
    city: 'New Delhi',
    date: '2027-03-06T20:00:00+05:30',
    doorsOpen: '18:00 IST',
    duration: '2h 45m',
    featured: true,
    startingPrice: 2500,
    totalCapacity: 12000,
    badge: 'Selling Fast',
    posterUrl:
      'https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?auto=format&fit=crop&w=1600&q=80',
    description:
      'Multi-platinum pop sensation Kaelen Vance brings the Solaris arena production to New Delhi with a full live brass ensemble, choreographed stage monoliths, and special guest appearances.',
    sections: [
      { id: 'VIP', name: 'VIP Front Stage', price: 14000, rows: 15, seatsPerRow: 40, tierOrder: 1 },
      { id: 'Premium', name: 'Premium Club', price: 8500, rows: 24, seatsPerRow: 100, tierOrder: 2 },
      { id: 'Gold', name: 'Gold Mezzanine', price: 5000, rows: 30, seatsPerRow: 120, tierOrder: 3 },
      { id: 'General', name: 'General Bowl', price: 2500, rows: 30, seatsPerRow: 180, tierOrder: 4 },
    ],
  },
  {
    id: 'evt-crimson-2026',
    title: 'Midnight Frequencies Arena Tour',
    artist: 'The Velvet Static',
    category: 'rock',
    venue: 'Bengaluru International Arena',
    city: 'Bengaluru',
    date: '2027-03-21T19:00:00+05:30',
    doorsOpen: '17:30 IST',
    duration: '2h 50m',
    featured: true,
    startingPrice: 1800,
    totalCapacity: 8000,
    badge: 'Final Tour Leg',
    posterUrl:
      'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=1600&q=80',
    description:
      'Raw analog guitars, towering Marshall stacks, and classic stadium anthems performed live in an electrifying one-night-only arena stop.',
    sections: [
      { id: 'VIP', name: 'VIP Pit Access', price: 9500, rows: 10, seatsPerRow: 40, tierOrder: 1 },
      { id: 'Premium', name: 'Premium Lower', price: 6000, rows: 20, seatsPerRow: 80, tierOrder: 2 },
      { id: 'Gold', name: 'Gold Tier', price: 3500, rows: 24, seatsPerRow: 100, tierOrder: 3 },
      { id: 'General', name: 'General Stand', price: 1800, rows: 30, seatsPerRow: 120, tierOrder: 4 },
    ],
  },
  {
    id: 'evt-neon-2026',
    title: 'Monolith & Strings — Live Orchestra',
    artist: 'Rohan Sen Ensemble',
    category: 'orchestral',
    venue: 'NMACC Grand Theatre',
    city: 'Mumbai',
    date: '2027-04-04T19:30:00+05:30',
    doorsOpen: '18:30 IST',
    duration: '2h 15m',
    featured: false,
    startingPrice: 3200,
    totalCapacity: 2400,
    badge: 'Acoustic Excellence',
    posterUrl:
      'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1600&q=80',
    description:
      'A 68-piece contemporary symphony orchestra performing reimagined cinematic scores and electronic suites in an acoustically engineered theatre.',
    sections: [
      { id: 'VIP', name: 'VIP Box', price: 11000, rows: 6, seatsPerRow: 30, tierOrder: 1 },
      { id: 'Premium', name: 'Premium Orchestra', price: 7200, rows: 12, seatsPerRow: 45, tierOrder: 2 },
      { id: 'Gold', name: 'Gold Dress Circle', price: 4800, rows: 14, seatsPerRow: 60, tierOrder: 3 },
      { id: 'General', name: 'General Balcony', price: 3200, rows: 14, seatsPerRow: 60, tierOrder: 4 },
    ],
  },
  {
    id: 'evt-cipher-2026',
    title: 'Concrete Dreams Tour',
    artist: 'KRS & Nova',
    category: 'hiphop',
    venue: 'Gachibowli Indoor Stadium',
    city: 'Hyderabad',
    date: '2027-04-18T20:00:00+05:30',
    doorsOpen: '18:30 IST',
    duration: '2h 30m',
    featured: false,
    startingPrice: 1500,
    totalCapacity: 6000,
    badge: 'New Date Added',
    posterUrl:
      'https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=1600&q=80',
    description:
      'High-octane lyricism, live sub-bass percussionists, and massive LED visual storytelling across a custom multi-level stage.',
    sections: [
      { id: 'VIP', name: 'VIP Front Rail', price: 8000, rows: 10, seatsPerRow: 40, tierOrder: 1 },
      { id: 'Premium', name: 'Premium Arena', price: 4900, rows: 20, seatsPerRow: 80, tierOrder: 2 },
      { id: 'Gold', name: 'Gold Bowl', price: 2900, rows: 20, seatsPerRow: 100, tierOrder: 3 },
      { id: 'General', name: 'General Upper', price: 1500, rows: 20, seatsPerRow: 100, tierOrder: 4 },
    ],
  },
  {
    id: 'evt-horizon-2026',
    title: 'Glass Horizon Acoustic & Synth',
    artist: 'Mira Sol',
    category: 'indie',
    venue: 'Mahalaxmi Amphitheatre',
    city: 'Pune',
    date: '2027-05-02T18:45:00+05:30',
    doorsOpen: '17:00 IST',
    duration: '2h 10m',
    featured: false,
    startingPrice: 1600,
    totalCapacity: 4000,
    badge: 'Open-Air Sunset Set',
    posterUrl:
      'https://images.unsplash.com/photo-1429962714451-bb934ecdc4ec?auto=format&fit=crop&w=1600&q=80',
    description:
      'An intimate twilight amphitheatre concert pairing warm analog synthesizers with string quartets under the open sky.',
    sections: [
      { id: 'VIP', name: 'VIP Lounge Deck', price: 7500, rows: 8, seatsPerRow: 40, tierOrder: 1 },
      { id: 'Premium', name: 'Premium Lawn Terrace', price: 4500, rows: 14, seatsPerRow: 70, tierOrder: 2 },
      { id: 'Gold', name: 'Gold Amphitheatre', price: 2800, rows: 15, seatsPerRow: 80, tierOrder: 3 },
      { id: 'General', name: 'General Crest', price: 1600, rows: 15, seatsPerRow: 100, tierOrder: 4 },
    ],
  },
];

// Deterministic fast pseudo-random occupancy generator so 50,000 seats
// load in milliseconds with realistic sold/held clusters.
export function getDeterministicSeatStatus(eventId, sectionId, rowIndex, seatIndex) {
  let hash = 2166136261;
  const key = `${eventId}:${sectionId}:${rowIndex}:${seatIndex}`;
  for (let i = 0; i < key.length; i += 1) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const bucket = (hash >>> 0) % 100;

  // Front center VIP has higher occupancy; upper General has more available seats
  const soldThreshold =
    sectionId === 'VIP' ? 38 : sectionId === 'Premium' ? 28 : sectionId === 'Gold' ? 20 : 14;
  const heldThreshold = soldThreshold + 6;

  if (bucket < soldThreshold) return SEAT_STATUS.SOLD;
  if (bucket < heldThreshold) return SEAT_STATUS.HELD;
  return SEAT_STATUS.AVAILABLE;
}

export function getRowLabel(index) {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  if (index < 26) return letters[index];
  const first = letters[Math.floor(index / 26) - 1];
  const second = letters[index % 26];
  return `${first}${second}`;
}

export function buildSeatId(eventId, sectionId, rowIndex, seatIndex) {
  return `${eventId}__${sectionId}__R${rowIndex + 1}__S${seatIndex + 1}`;
}

export function parseSeatId(seatId) {
  const parts = String(seatId).split('__');
  if (parts.length !== 4) return null;
  const [eventId, sectionId, rowPart, seatPart] = parts;
  const rowIndex = Number(rowPart.replace('R', '')) - 1;
  const seatIndex = Number(seatPart.replace('S', '')) - 1;
  if (Number.isNaN(rowIndex) || Number.isNaN(seatIndex)) return null;
  return { eventId, sectionId, rowIndex, seatIndex };
}
