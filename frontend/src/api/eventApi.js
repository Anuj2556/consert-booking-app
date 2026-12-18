import {
  activateDemoMode,
  axiosInstance,
  getDemoModeState,
  isNetworkUnavailableError,
  normalizeApiError,
} from './axiosInstance';
import { INITIAL_DEMO_EVENTS } from './demoData';
import { mockAdapter } from './mockAdapter';

function normalizeEvent(evt, index = 0) {
  if (!evt) return null;
  const fallbackPoster = INITIAL_DEMO_EVENTS[index % INITIAL_DEMO_EVENTS.length]?.posterUrl;
  const id = (evt._id || evt.id || '').toString();
  return {
    ...evt,
    id,
    date: evt.eventDate || evt.date,
    eventDate: evt.eventDate || evt.date,
    artist: evt.artist || evt.venue || 'Live Tour',
    category: evt.category || 'pop',
    totalCapacity: evt.totalSeats ?? evt.totalCapacity ?? 0,
    totalSeats: evt.totalSeats ?? evt.totalCapacity ?? 0,
    startingPrice: evt.startingPrice ?? 1500,
    posterUrl: evt.posterUrl || fallbackPoster,
    badge:
      evt.badge ||
      (evt.bookingStatus === 'OPEN'
        ? 'On Sale'
        : evt.bookingStatus === 'SOLD_OUT'
        ? 'Sold Out'
        : undefined),
    featured: typeof evt.featured === 'boolean' ? evt.featured : index < 3,
  };
}

function normalizeSeat(seat) {
  const id = (seat.seatId || seat._id || seat.id || '').toString();
  return {
    ...seat,
    id,
    seatId: id,
    section: seat.section,
    sectionName: seat.sectionName || seat.section,
    row: seat.row,
    seatNumber: seat.seatNumber,
    price: Number(seat.price || 0),
    status: String(seat.status || 'AVAILABLE').toLowerCase(),
    holdExpiresAt: seat.holdExpiresAt || null,
  };
}

function buildSectionSummaryFromSeats(seats) {
  const map = new Map();
  for (let i = 0; i < seats.length; i += 1) {
    const s = seats[i];
    if (!map.has(s.section)) {
      map.set(s.section, {
        id: s.section,
        name: s.sectionName || s.section,
        price: s.price,
        totalSeats: 0,
        availableSeats: 0,
        heldSeats: 0,
        soldSeats: 0,
        rowsSet: new Set(),
      });
    }
    const entry = map.get(s.section);
    entry.totalSeats += 1;
    entry.rowsSet.add(s.row);
    if (s.price < entry.price) entry.price = s.price;
    if (s.status === 'sold') entry.soldSeats += 1;
    else if (s.status === 'held') entry.heldSeats += 1;
    else entry.availableSeats += 1;
  }

  return Array.from(map.values())
    .sort((a, b) => b.price - a.price)
    .map((sec, idx) => ({
      id: sec.id,
      name: sec.name,
      price: sec.price,
      totalSeats: sec.totalSeats,
      availableSeats: sec.availableSeats,
      heldSeats: sec.heldSeats,
      soldSeats: sec.soldSeats,
      rows: sec.rowsSet.size,
      seatsPerRow: Math.ceil(sec.totalSeats / Math.max(1, sec.rowsSet.size)),
      tierOrder: idx + 1,
    }));
}

export const eventApi = {
  async getEvents(params = {}) {
    if (getDemoModeState().active) {
      return mockAdapter.getEvents();
    }
    try {
      const { data } = await axiosInstance.get('/api/events', {
        params: { limit: 100, ...params },
      });
      const payload = data?.data || data;
      const rawList = Array.isArray(payload)
        ? payload
        : payload?.items || payload?.events || [];
      return {
        events: rawList.map((evt, idx) => normalizeEvent(evt, idx)),
        pagination: payload?.pagination || null,
        isDemo: false,
      };
    } catch (error) {
      if (isNetworkUnavailableError(error)) {
        activateDemoMode('Backend API unreachable. Showing simulated concert events.');
        return mockAdapter.getEvents();
      }
      throw normalizeApiError(error);
    }
  },

  async getEventById(eventId) {
    if (getDemoModeState().active) {
      return mockAdapter.getEventById(eventId);
    }
    try {
      const { data } = await axiosInstance.get(`/api/events/${eventId}`);
      const payload = data?.data || data;
      const event = normalizeEvent(payload?.event || payload);
      return { event, isDemo: false };
    } catch (error) {
      if (isNetworkUnavailableError(error)) {
        activateDemoMode('Backend API unreachable. Showing simulated concert details.');
        return mockAdapter.getEventById(eventId);
      }
      throw normalizeApiError(error);
    }
  },

  async getEventSeats(eventId, params = {}) {
    if (getDemoModeState().active) {
      return mockAdapter.getEventSeats(eventId, params);
    }
    try {
      // Backend caps limit at 5000 per page; fetch page 1 and iterate remaining pages if needed
      const limit = Math.min(5000, params.limit || 5000);
      const queryParams = { page: 1, limit };
      if (params.section && params.section !== 'all') {
        queryParams.section = params.section;
      }

      const firstRes = await axiosInstance.get(`/api/events/${eventId}/seats`, {
        params: queryParams,
      });
      const firstPayload = firstRes.data?.data || firstRes.data;
      const firstRaw = Array.isArray(firstPayload)
        ? firstPayload
        : firstPayload?.seats || [];
      let allRawSeats = [...firstRaw];

      const totalPages = firstPayload?.pagination?.totalPages || 1;
      if (totalPages > 1) {
        const pagePromises = [];
        for (let p = 2; p <= totalPages; p += 1) {
          pagePromises.push(
            axiosInstance.get(`/api/events/${eventId}/seats`, {
              params: { ...queryParams, page: p },
            })
          );
        }
        const restResponses = await Promise.all(pagePromises);
        restResponses.forEach((res) => {
          const pl = res.data?.data || res.data;
          const list = Array.isArray(pl) ? pl : pl?.seats || [];
          allRawSeats = allRawSeats.concat(list);
        });
      }

      const seats = allRawSeats.map(normalizeSeat);
      const sections = firstPayload?.sections || buildSectionSummaryFromSeats(seats);

      return {
        eventId,
        seats,
        sections,
        summary: firstPayload?.summary || null,
        isDemo: false,
      };
    } catch (error) {
      if (isNetworkUnavailableError(error)) {
        activateDemoMode('Backend API unreachable. Interactive 50,000-seat demo arena active.');
        return mockAdapter.getEventSeats(eventId, params);
      }
      throw normalizeApiError(error);
    }
  },
};
