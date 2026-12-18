import { MAX_SEATS_PER_BOOKING, SEAT_STATUS } from '../utils/constants';
import {
  buildSeatId,
  DEMO_USERS,
  getDeterministicSeatStatus,
  getRowLabel,
  INITIAL_DEMO_EVENTS,
  parseSeatId,
} from './demoData';

const HOLD_TTL_MS = 5 * 60 * 1000; // 5 minutes
const NETWORK_SIM_DELAY_MS = 220;

const demoStore = {
  events: structuredClone(INITIAL_DEMO_EVENTS),
  // Map<eventId, Map<seatId, { status, heldBy, holdId, expiresAt }>>
  seatOverrides: new Map(),
  // Map<holdId, { id, eventId, userId, seats, totalAmount, expiresAt, createdAt }>
  holds: new Map(),
  // Map<idempotencyKey, booking>
  idempotencyCache: new Map(),
  // Array<booking>
  bookings: [
    {
      id: 'BKG-894210',
      bookingReference: 'VNR-894210',
      eventId: 'evt-solaris-2026',
      userId: 'usr-demo-fan',
      userName: 'Aarav Mehta',
      userEmail: 'fan@venuora.demo',
      eventTitle: 'Solaris: After Hours Live',
      artist: 'Kaelen Vance',
      venue: 'Jawaharlal Nehru Stadium',
      city: 'New Delhi',
      eventDate: '2027-03-06T20:00:00+05:30',
      posterUrl: INITIAL_DEMO_EVENTS[1].posterUrl,
      seats: [
        {
          id: 'evt-solaris-2026__Premium__R4__S18',
          section: 'Premium',
          sectionName: 'Premium Club',
          row: 'D',
          seatNumber: 18,
          price: 8500,
        },
        {
          id: 'evt-solaris-2026__Premium__R4__S19',
          section: 'Premium',
          sectionName: 'Premium Club',
          row: 'D',
          seatNumber: 19,
          price: 8500,
        },
      ],
      totalAmount: 17000,
      paymentMethod: 'demo_card',
      paymentStatus: 'paid',
      status: 'confirmed',
      createdAt: '2026-12-10T11:20:00Z',
    },
    {
      id: 'BKG-741009',
      bookingReference: 'VNR-741009',
      eventId: 'evt-past-demo',
      userId: 'usr-demo-fan',
      userName: 'Aarav Mehta',
      userEmail: 'fan@venuora.demo',
      eventTitle: 'Echo Chamber World Finale',
      artist: 'Aether & The Echoes',
      venue: 'DY Patil Stadium',
      city: 'Mumbai',
      eventDate: '2026-04-12T19:30:00+05:30',
      posterUrl: INITIAL_DEMO_EVENTS[0].posterUrl,
      seats: [
        {
          id: 'evt-past-demo__Gold__R8__S42',
          section: 'Gold',
          sectionName: 'Gold Mid Tier',
          row: 'H',
          seatNumber: 42,
          price: 4500,
        },
      ],
      totalAmount: 4500,
      paymentMethod: 'demo_upi',
      paymentStatus: 'paid',
      status: 'confirmed',
      createdAt: '2026-02-19T09:10:00Z',
    },
  ],
  users: [...DEMO_USERS],
  currentUser: null,
};

function delay(ms = NETWORK_SIM_DELAY_MS) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getEventOverrideMap(eventId) {
  if (!demoStore.seatOverrides.has(eventId)) {
    demoStore.seatOverrides.set(eventId, new Map());
  }
  return demoStore.seatOverrides.get(eventId);
}

function purgeExpiredDemoHolds() {
  const now = Date.now();
  for (const [holdId, hold] of demoStore.holds.entries()) {
    if (hold.expiresAt <= now) {
      const overrides = getEventOverrideMap(hold.eventId);
      for (const seat of hold.seats) {
        const current = overrides.get(seat.id);
        if (current && current.holdId === holdId && current.status === SEAT_STATUS.HELD) {
          overrides.delete(seat.id);
        }
      }
      demoStore.holds.delete(holdId);
    }
  }
}

function getEffectiveSeatStatus(eventId, sectionId, rowIndex, seatIndex) {
  const seatId = buildSeatId(eventId, sectionId, rowIndex, seatIndex);
  const overrides = getEventOverrideMap(eventId);
  const override = overrides.get(seatId);
  if (override) {
    if (override.status === SEAT_STATUS.HELD && override.expiresAt && override.expiresAt <= Date.now()) {
      overrides.delete(seatId);
    } else {
      return override;
    }
  }
  return {
    status: getDeterministicSeatStatus(eventId, sectionId, rowIndex, seatIndex),
    heldBy: null,
  };
}

function computeSectionStats(event) {
  purgeExpiredDemoHolds();
  const sections = event.sections || [];
  let totalSeats = 0;
  let availableSeats = 0;
  let heldSeats = 0;
  let soldSeats = 0;

  const sectionSummaries = sections.map((sec) => {
    const secTotal = sec.rows * sec.seatsPerRow;
    let secAvail = 0;
    let secHeld = 0;
    let secSold = 0;

    for (let r = 0; r < sec.rows; r += 1) {
      for (let s = 0; s < sec.seatsPerRow; s += 1) {
        const st = getEffectiveSeatStatus(event.id, sec.id, r, s).status;
        if (st === SEAT_STATUS.SOLD) secSold += 1;
        else if (st === SEAT_STATUS.HELD) secHeld += 1;
        else secAvail += 1;
      }
    }

    totalSeats += secTotal;
    availableSeats += secAvail;
    heldSeats += secHeld;
    soldSeats += secSold;

    return {
      ...sec,
      totalSeats: secTotal,
      availableSeats: secAvail,
      heldSeats: secHeld,
      soldSeats: secSold,
    };
  });

  return {
    totalSeats,
    availableSeats,
    heldSeats,
    soldSeats,
    sections: sectionSummaries,
  };
}

function buildSectionSeats(event, section) {
  const seats = [];
  for (let r = 0; r < section.rows; r += 1) {
    const rowLabel = getRowLabel(r);
    for (let s = 0; s < section.seatsPerRow; s += 1) {
      const effective = getEffectiveSeatStatus(event.id, section.id, r, s);
      seats.push({
        id: buildSeatId(event.id, section.id, r, s),
        section: section.id,
        sectionName: section.name,
        row: rowLabel,
        rowIndex: r,
        seatNumber: s + 1,
        seatIndex: s,
        price: section.price,
        status: effective.status,
        heldBy: effective.heldBy || null,
      });
    }
  }
  return seats;
}

function makeError(message, status = 400, code = 'DEMO_ERROR') {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  err.isDemoError = true;
  return err;
}

export const mockAdapter = {
  async login({ email, password }) {
    await delay();
    if (!email || !password) {
      throw makeError('Email and password are required.', 400, 'VALIDATION_ERROR');
    }
    const found = demoStore.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    const user = found || {
      id: `usr-${Date.now()}`,
      fullName: email.split('@')[0].replace(/[._-]/g, ' '),
      email: email.trim(),
      role: email.toLowerCase().includes('admin') ? 'admin' : 'user',
    };
    demoStore.currentUser = user;
    return {
      user,
      isDemo: true,
    };
  },

  async register({ fullName, email, password }) {
    await delay();
    if (!fullName || !email || !password) {
      throw makeError('All registration fields are required.', 400, 'VALIDATION_ERROR');
    }
    const existing = demoStore.users.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase()
    );
    if (existing) {
      throw makeError('An account with this email already exists in demo store.', 409, 'EMAIL_EXISTS');
    }
    const newUser = {
      id: `usr-${Date.now()}`,
      fullName: fullName.trim(),
      email: email.trim(),
      role: 'user',
    };
    demoStore.users.push(newUser);
    demoStore.currentUser = newUser;
    return { user: newUser, isDemo: true };
  },

  async getMe() {
    await delay(100);
    if (!demoStore.currentUser) {
      throw makeError('Not authenticated', 401, 'UNAUTHORIZED');
    }
    return { user: demoStore.currentUser, isDemo: true };
  },

  setCurrentUser(user) {
    demoStore.currentUser = user;
  },

  async getEvents() {
    await delay();
    return {
      events: demoStore.events.map((evt) => ({
        ...evt,
        totalCapacity:
          evt.sections?.reduce((acc, s) => acc + s.rows * s.seatsPerRow, 0) || evt.totalCapacity,
      })),
      isDemo: true,
    };
  },

  async getEventById(eventId) {
    await delay();
    const evt = demoStore.events.find((e) => e.id === eventId);
    if (!evt) {
      throw makeError('Concert event not found.', 404, 'EVENT_NOT_FOUND');
    }
    const stats = computeSectionStats(evt);
    return {
      event: {
        ...evt,
        ...stats,
      },
      isDemo: true,
    };
  },

  async getEventSeats(eventId, { section } = {}) {
    await delay(120);
    const evt = demoStore.events.find((e) => e.id === eventId);
    if (!evt) {
      throw makeError('Concert event not found.', 404, 'EVENT_NOT_FOUND');
    }

    const stats = computeSectionStats(evt);

    // If a specific section is requested, return only that section's seats
    if (section && section !== 'all') {
      const targetSec = evt.sections.find((s) => s.id === section);
      if (!targetSec) {
        throw makeError('Requested seating section not found.', 404, 'SECTION_NOT_FOUND');
      }
      return {
        eventId: evt.id,
        sections: stats.sections,
        summary: {
          totalSeats: stats.totalSeats,
          availableSeats: stats.availableSeats,
          heldSeats: stats.heldSeats,
          soldSeats: stats.soldSeats,
        },
        seats: buildSectionSeats(evt, targetSec),
        isDemo: true,
      };
    }

    // Full arena load: generates all sections cleanly (up to 50,000 seats in ~30-60ms)
    const allSeats = [];
    for (const sec of evt.sections) {
      allSeats.push(...buildSectionSeats(evt, sec));
    }

    return {
      eventId: evt.id,
      sections: stats.sections,
      summary: {
        totalSeats: stats.totalSeats,
        availableSeats: stats.availableSeats,
        heldSeats: stats.heldSeats,
        soldSeats: stats.soldSeats,
      },
      seats: allSeats,
      isDemo: true,
    };
  },

  async holdSeats({ eventId, seatIds, userId }) {
    await delay(300);
    purgeExpiredDemoHolds();

    if (!Array.isArray(seatIds) || seatIds.length === 0) {
      throw makeError('Select at least one seat to continue.', 400, 'NO_SEATS_SELECTED');
    }
    if (seatIds.length > MAX_SEATS_PER_BOOKING) {
      throw makeError(
        `Maximum ${MAX_SEATS_PER_BOOKING} seats can be held per booking.`,
        400,
        'MAX_SEATS_EXCEEDED'
      );
    }

    const evt = demoStore.events.find((e) => e.id === eventId);
    if (!evt) {
      throw makeError('Event not found.', 404, 'EVENT_NOT_FOUND');
    }

    const overrides = getEventOverrideMap(eventId);
    const resolvedSeats = [];
    const conflicts = [];

    for (const seatId of seatIds) {
      const parsed = parseSeatId(seatId);
      if (!parsed || parsed.eventId !== eventId) {
        conflicts.push(seatId);
        continue;
      }
      const sec = evt.sections.find((s) => s.id === parsed.sectionId);
      if (!sec) {
        conflicts.push(seatId);
        continue;
      }
      const effective = getEffectiveSeatStatus(
        eventId,
        parsed.sectionId,
        parsed.rowIndex,
        parsed.seatIndex
      );
      if (effective.status === SEAT_STATUS.SOLD) {
        conflicts.push(seatId);
        continue;
      }
      if (effective.status === SEAT_STATUS.HELD && effective.heldBy !== userId) {
        conflicts.push(seatId);
        continue;
      }

      resolvedSeats.push({
        id: seatId,
        section: sec.id,
        sectionName: sec.name,
        row: getRowLabel(parsed.rowIndex),
        seatNumber: parsed.seatIndex + 1,
        price: sec.price,
      });
    }

    if (conflicts.length > 0) {
      const err = makeError(
        'One or more selected seats were just reserved or sold by another fan. Please update your selection.',
        409,
        'SEAT_CONFLICT'
      );
      err.conflictSeatIds = conflicts;
      throw err;
    }

    const holdId = `hold_demo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const expiresAt = new Date(Date.now() + HOLD_TTL_MS).toISOString();

    for (const seat of resolvedSeats) {
      overrides.set(seat.id, {
        status: SEAT_STATUS.HELD,
        heldBy: userId || 'demo-user',
        holdId,
        expiresAt: Date.parse(expiresAt),
      });
    }

    const totalAmount = resolvedSeats.reduce((sum, s) => sum + s.price, 0);
    const holdRecord = {
      holdId,
      eventId: evt.id,
      userId: userId || 'demo-user',
      seats: resolvedSeats,
      totalAmount,
      expiresAt,
      createdAt: new Date().toISOString(),
    };
    demoStore.holds.set(holdId, holdRecord);

    return {
      holdId,
      expiresAt,
      seats: resolvedSeats,
      totalAmount,
      event: {
        id: evt.id,
        title: evt.title,
        artist: evt.artist,
        venue: evt.venue,
        city: evt.city,
        date: evt.date,
        posterUrl: evt.posterUrl,
      },
      isDemo: true,
    };
  },

  async checkout({ holdId, paymentMethod, idempotencyKey, simulateFailure = false }) {
    await delay(550);
    purgeExpiredDemoHolds();

    if (!idempotencyKey) {
      throw makeError('Missing idempotency key.', 400, 'MISSING_IDEMPOTENCY_KEY');
    }

    if (demoStore.idempotencyCache.has(idempotencyKey)) {
      return {
        booking: demoStore.idempotencyCache.get(idempotencyKey),
        idempotentReplay: true,
        isDemo: true,
      };
    }

    const hold = demoStore.holds.get(holdId);
    if (!hold || Date.parse(hold.expiresAt) <= Date.now()) {
      throw makeError(
        'Your 5-minute seat hold has expired. Please return to seat selection.',
        410,
        'HOLD_EXPIRED'
      );
    }

    if (simulateFailure) {
      throw makeError(
        'Simulated payment declined by demo gateway. You may retry before your hold expires.',
        402,
        'PAYMENT_FAILED'
      );
    }

    const evt = demoStore.events.find((e) => e.id === hold.eventId);
    const overrides = getEventOverrideMap(hold.eventId);
    for (const seat of hold.seats) {
      overrides.set(seat.id, {
        status: SEAT_STATUS.SOLD,
        heldBy: null,
        holdId: null,
        expiresAt: null,
      });
    }
    demoStore.holds.delete(holdId);

    const activeUser = demoStore.currentUser || DEMO_USERS[0];
    const refDigits = Math.floor(100000 + Math.random() * 900000);
    const booking = {
      id: `BKG-${refDigits}`,
      bookingReference: `VNR-${refDigits}`,
      eventId: hold.eventId,
      userId: activeUser.id,
      userName: activeUser.fullName,
      userEmail: activeUser.email,
      eventTitle: evt?.title || 'Concert Event',
      artist: evt?.artist || 'Featured Artist',
      venue: evt?.venue || 'Main Arena',
      city: evt?.city || '',
      eventDate: evt?.date || new Date().toISOString(),
      posterUrl: evt?.posterUrl || '',
      seats: hold.seats,
      totalAmount: hold.totalAmount,
      paymentMethod: paymentMethod || 'demo_card',
      paymentStatus: 'paid',
      status: 'confirmed',
      createdAt: new Date().toISOString(),
      isDemo: true,
    };

    demoStore.bookings.unshift(booking);
    demoStore.idempotencyCache.set(idempotencyKey, booking);

    return {
      booking,
      isDemo: true,
    };
  },

  async getMyBookings(userId) {
    await delay();
    const list = userId
      ? demoStore.bookings.filter((b) => b.userId === userId || b.userId === 'usr-demo-fan')
      : demoStore.bookings;
    return { bookings: list, isDemo: true };
  },

  async getBookingById(bookingId) {
    await delay();
    const booking = demoStore.bookings.find(
      (b) => b.id === bookingId || b.bookingReference === bookingId
    );
    if (!booking) {
      throw makeError('Booking not found.', 404, 'BOOKING_NOT_FOUND');
    }
    return { booking, isDemo: true };
  },

  async createEvent(payload) {
    await delay(300);
    const id = `evt-${Date.now()}`;
    const sections =
      payload.sections && payload.sections.length > 0
        ? payload.sections
        : [
            { id: 'VIP', name: 'VIP Floor', price: Number(payload.vipPrice || 9500), rows: 10, seatsPerRow: 30, tierOrder: 1 },
            { id: 'Premium', name: 'Premium Bowl', price: Number(payload.premiumPrice || 5500), rows: 20, seatsPerRow: 60, tierOrder: 2 },
            { id: 'Gold', name: 'Gold Tier', price: Number(payload.goldPrice || 3200), rows: 25, seatsPerRow: 80, tierOrder: 3 },
            { id: 'General', name: 'General Stand', price: Number(payload.generalPrice || 1500), rows: 30, seatsPerRow: 100, tierOrder: 4 },
          ];
    const totalCapacity = sections.reduce((sum, s) => sum + s.rows * s.seatsPerRow, 0);
    const startingPrice = Math.min(...sections.map((s) => Number(s.price)));
    const newEvent = {
      id,
      title: payload.title,
      artist: payload.artist,
      category: payload.category || 'pop',
      venue: payload.venue,
      city: payload.city,
      date: payload.date,
      doorsOpen: payload.doorsOpen || '18:00 IST',
      duration: payload.duration || '2h 30m',
      featured: Boolean(payload.featured),
      startingPrice,
      totalCapacity,
      badge: payload.badge || 'Newly Announced',
      posterUrl:
        payload.posterUrl ||
        'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=1600&q=80',
      description: payload.description || 'Live arena concert experience.',
      sections,
    };
    demoStore.events.unshift(newEvent);
    return { event: newEvent, isDemo: true };
  },

  async updateEvent(eventId, payload) {
    await delay(250);
    const idx = demoStore.events.findIndex((e) => e.id === eventId);
    if (idx === -1) throw makeError('Event not found.', 404, 'EVENT_NOT_FOUND');
    demoStore.events[idx] = { ...demoStore.events[idx], ...payload };
    return { event: demoStore.events[idx], isDemo: true };
  },

  async generateSeats(eventId, payload) {
    await delay(300);
    const evt = demoStore.events.find((e) => e.id === eventId);
    if (!evt) throw makeError('Event not found.', 404, 'EVENT_NOT_FOUND');
    if (Array.isArray(payload?.sections) && payload.sections.length > 0) {
      evt.sections = payload.sections;
      evt.totalCapacity = payload.sections.reduce((s, sec) => s + sec.rows * sec.seatsPerRow, 0);
      evt.startingPrice = Math.min(...payload.sections.map((s) => Number(s.price)));
    }
    const stats = computeSectionStats(evt);
    return { eventId, ...stats, isDemo: true };
  },

  async getEventStatistics(eventId) {
    await delay(180);
    const evt = demoStore.events.find((e) => e.id === eventId);
    if (!evt) throw makeError('Event not found.', 404, 'EVENT_NOT_FOUND');
    const stats = computeSectionStats(evt);
    const eventBookings = demoStore.bookings.filter((b) => b.eventId === eventId);
    const estimatedRevenue = stats.sections.reduce(
      (sum, sec) => sum + sec.soldSeats * sec.price,
      0
    );
    return {
      eventId,
      eventTitle: evt.title,
      ...stats,
      bookingCount: eventBookings.length,
      estimatedRevenue,
      recentBookings: demoStore.bookings.slice(0, 10),
      isDemo: true,
    };
  },

  async getAdminBookings() {
    await delay();
    return {
      bookings: demoStore.bookings,
      totalCount: demoStore.bookings.length,
      isDemo: true,
    };
  },
};
