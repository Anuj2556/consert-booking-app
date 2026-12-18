import {
  activateDemoMode,
  axiosInstance,
  getDemoModeState,
  isNetworkUnavailableError,
  normalizeApiError,
} from './axiosInstance';
import { mockAdapter } from './mockAdapter';

function mapDemoPaymentMethod(paymentMethod, simulateFailure) {
  if (simulateFailure) return 'CARD_DECLINED';
  if (paymentMethod === 'demo_upi') return 'UPI_SUCCESS';
  return 'CARD_SUCCESS';
}

export function normalizeBooking(raw) {
  if (!raw) return null;
  const eventObj = raw.eventId && typeof raw.eventId === 'object' ? raw.eventId : null;
  const userObj = raw.userId && typeof raw.userId === 'object' ? raw.userId : null;
  const id = (raw._id || raw.id || '').toString();
  const status = String(raw.status || 'confirmed').toLowerCase();

  return {
    ...raw,
    id,
    bookingReference: raw.bookingReference || raw.paymentReference || id,
    eventId: eventObj?._id?.toString() || raw.eventId?.toString() || raw.eventId,
    eventTitle: raw.eventTitle || eventObj?.title || 'Concert Event',
    venue: raw.venue || eventObj?.venue || 'Main Arena',
    city: raw.city || eventObj?.city || '',
    eventDate: raw.eventDate || eventObj?.eventDate || raw.createdAt,
    userName: raw.userName || userObj?.name || '',
    userEmail: raw.userEmail || userObj?.email || '',
    seats: (raw.seats || []).map((s) => ({
      ...s,
      id: (s.seatId || s._id || s.id || `${s.section}-${s.row}-${s.seatNumber}`).toString(),
      sectionName: s.sectionName || s.section,
    })),
    status,
    paymentStatus:
      raw.paymentStatus || (status === 'confirmed' ? 'paid' : status === 'failed' ? 'failed' : 'pending'),
  };
}

export const bookingApi = {
  async holdSeats({ eventId, seatIds, userId }) {
    if (getDemoModeState().active) {
      return mockAdapter.holdSeats({ eventId, seatIds, userId });
    }
    try {
      // Backend holdSeatsSchema uses .strict() and accepts { eventId, seatIds }
      const { data } = await axiosInstance.post('/api/bookings/hold', {
        eventId,
        seatIds,
      });
      const payload = data?.data || data;
      return {
        holdId: payload.holdId || payload.id,
        expiresAt: payload.expiresAt,
        seats: (payload.seats || []).map((s) => ({
          ...s,
          id: (s.seatId || s._id || s.id).toString(),
          sectionName: s.sectionName || s.section,
          status: String(s.status || 'HELD').toLowerCase(),
        })),
        totalAmount: payload.totalAmount,
        event: payload.event || null,
        isDemo: false,
      };
    } catch (error) {
      if (isNetworkUnavailableError(error)) {
        activateDemoMode('Backend API unreachable. Simulated seat hold created in Demo Mode.');
        return mockAdapter.holdSeats({ eventId, seatIds, userId });
      }
      throw normalizeApiError(error);
    }
  },

  async checkout({ holdId, paymentMethod, idempotencyKey, simulateFailure = false }) {
    // CRITICAL SAFETY RULE: Never silently simulate a booking confirmation when a live checkout
    // loses internet connectivity.
    if (getDemoModeState().active) {
      return mockAdapter.checkout({ holdId, paymentMethod, idempotencyKey, simulateFailure });
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      throw normalizeApiError({
        message: 'Internet connection lost. Your payment was NOT confirmed—please reconnect and retry.',
        status: 0,
      });
    }

    try {
      // Backend checkoutSchema uses .strict() with { holdId, idempotencyKey, demoPaymentMethod }
      // and CORS allowedHeaders does NOT allow a custom Idempotency-Key header.
      const { data } = await axiosInstance.post('/api/bookings/checkout', {
        holdId,
        idempotencyKey,
        demoPaymentMethod: mapDemoPaymentMethod(paymentMethod, simulateFailure),
      });
      const payload = data?.data || data;
      return {
        booking: normalizeBooking(payload.booking || payload),
        idempotentReplay: Boolean(payload.idempotentReplay),
        isDemo: false,
      };
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  async getMyBookings(userId) {
    if (getDemoModeState().active) {
      return mockAdapter.getMyBookings(userId);
    }
    try {
      const { data } = await axiosInstance.get('/api/bookings/my-bookings', {
        params: { limit: 100 },
      });
      const payload = data?.data || data;
      const list = Array.isArray(payload)
        ? payload
        : payload?.items || payload?.bookings || [];
      return {
        bookings: list.map(normalizeBooking),
        isDemo: false,
      };
    } catch (error) {
      if (isNetworkUnavailableError(error)) {
        activateDemoMode('Backend API unreachable. Showing simulated booking history.');
        return mockAdapter.getMyBookings(userId);
      }
      throw normalizeApiError(error);
    }
  },

  async getBookingById(bookingId) {
    if (getDemoModeState().active) {
      return mockAdapter.getBookingById(bookingId);
    }
    try {
      const { data } = await axiosInstance.get(`/api/bookings/${bookingId}`);
      const payload = data?.data || data;
      return {
        booking: normalizeBooking(payload.booking || payload),
        isDemo: false,
      };
    } catch (error) {
      if (isNetworkUnavailableError(error)) {
        activateDemoMode('Backend API unreachable. Showing simulated booking confirmation.');
        return mockAdapter.getBookingById(bookingId);
      }
      throw normalizeApiError(error);
    }
  },
};
