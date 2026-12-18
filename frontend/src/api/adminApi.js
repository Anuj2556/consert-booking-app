import {
  activateDemoMode,
  axiosInstance,
  getDemoModeState,
  isNetworkUnavailableError,
  normalizeApiError,
} from './axiosInstance';
import { normalizeBooking } from './bookingApi';
import { mockAdapter } from './mockAdapter';

export const adminApi = {
  async createEvent(payload) {
    if (getDemoModeState().active) {
      return mockAdapter.createEvent(payload);
    }
    try {
      // Backend createEventSchema uses .strict()
      const strictBody = {
        title: payload.title,
        description: payload.description,
        venue: payload.venue,
        city: payload.city,
        eventDate: payload.eventDate || payload.date,
        ...(payload.bookingStatus ? { bookingStatus: payload.bookingStatus } : {}),
      };
      const { data } = await axiosInstance.post('/api/admin/events', strictBody);
      const unwrapped = data?.data || data;
      const evt = unwrapped.event || unwrapped;
      return {
        event: { ...evt, id: (evt._id || evt.id).toString() },
        isDemo: false,
      };
    } catch (error) {
      if (isNetworkUnavailableError(error)) {
        activateDemoMode('Backend API unreachable. Event created in Demo Mode.');
        return mockAdapter.createEvent(payload);
      }
      throw normalizeApiError(error);
    }
  },

  async updateEvent(eventId, payload) {
    if (getDemoModeState().active) {
      return mockAdapter.updateEvent(eventId, payload);
    }
    try {
      // Backend updateEventSchema uses .strict() on title, description, venue, city, eventDate, bookingStatus
      const strictBody = {};
      ['title', 'description', 'venue', 'city', 'bookingStatus'].forEach((key) => {
        if (payload[key] !== undefined) strictBody[key] = payload[key];
      });
      if (payload.eventDate || payload.date) {
        strictBody.eventDate = payload.eventDate || payload.date;
      }

      const { data } = await axiosInstance.put(`/api/admin/events/${eventId}`, strictBody);
      const unwrapped = data?.data || data;
      return { event: unwrapped.event || unwrapped, isDemo: false };
    } catch (error) {
      if (isNetworkUnavailableError(error)) {
        activateDemoMode('Backend API unreachable. Event updated in Demo Mode.');
        return mockAdapter.updateEvent(eventId, payload);
      }
      throw normalizeApiError(error);
    }
  },

  async generateSeats(eventId, payload) {
    if (getDemoModeState().active) {
      return mockAdapter.generateSeats(eventId, payload);
    }
    try {
      // Backend generateSeatsSchema expects { sections: [{ name, rows, seatsPerRow, price }] }
      const sections = (payload?.sections || []).map((s) => ({
        name: s.name || s.id,
        rows: Number(s.rows),
        seatsPerRow: Number(s.seatsPerRow),
        price: Number(s.price),
      }));
      const { data } = await axiosInstance.post(
        `/api/admin/events/${eventId}/generate-seats`,
        { sections }
      );
      return { ...(data?.data || data), isDemo: false };
    } catch (error) {
      if (isNetworkUnavailableError(error)) {
        activateDemoMode('Backend API unreachable. Seats generated in Demo Mode.');
        return mockAdapter.generateSeats(eventId, payload);
      }
      throw normalizeApiError(error);
    }
  },

  async getEventStatistics(eventId) {
    if (getDemoModeState().active) {
      return mockAdapter.getEventStatistics(eventId);
    }
    try {
      const { data } = await axiosInstance.get(`/api/admin/events/${eventId}/statistics`);
      const stats = data?.data || data;
      const seatStats = stats.seats || {};
      const bookingStats = stats.bookings || {};
      const sectionEntries = Object.entries(seatStats.sections || {}).map(([name, counts]) => ({
        id: name,
        name,
        price: null,
        availableSeats: counts.available || 0,
        heldSeats: counts.held || 0,
        soldSeats: counts.sold || 0,
        totalSeats: counts.total || 0,
      }));

      return {
        eventId,
        eventTitle: stats.event?.title || '',
        totalSeats: seatStats.totalSeats || 0,
        availableSeats: seatStats.availableSeats || 0,
        heldSeats: seatStats.heldSeats || 0,
        soldSeats: seatStats.soldSeats || 0,
        estimatedRevenue:
          bookingStats.totalConfirmedRevenue ?? seatStats.confirmedSeatRevenue ?? 0,
        bookingCount: bookingStats.confirmedBookings || 0,
        sections: sectionEntries,
        isDemo: false,
      };
    } catch (error) {
      if (isNetworkUnavailableError(error)) {
        activateDemoMode('Backend API unreachable. Showing simulated event statistics.');
        return mockAdapter.getEventStatistics(eventId);
      }
      throw normalizeApiError(error);
    }
  },

  async getRecentBookings() {
    if (getDemoModeState().active) {
      return mockAdapter.getAdminBookings();
    }
    try {
      const { data } = await axiosInstance.get('/api/admin/bookings', {
        params: { limit: 50 },
      });
      const unwrapped = data?.data || data;
      const raw = Array.isArray(unwrapped)
        ? unwrapped
        : unwrapped?.items || unwrapped?.bookings || [];
      return {
        bookings: raw.map(normalizeBooking),
        totalCount: unwrapped?.pagination?.total || raw.length,
        isDemo: false,
      };
    } catch (error) {
      if (isNetworkUnavailableError(error)) {
        activateDemoMode('Backend API unreachable. Showing simulated admin bookings.');
        return mockAdapter.getAdminBookings();
      }
      throw normalizeApiError(error);
    }
  },
};
