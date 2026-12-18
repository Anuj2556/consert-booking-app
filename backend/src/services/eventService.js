import { eventRepository } from '../repositories/eventRepository.js';
import { seatRepository } from '../repositories/seatRepository.js';
import { ApiError } from '../utils/apiError.js';

const EVENT_CACHE_TTL_MS = 60_000;
const eventMetadataCache = new Map();

export const eventService = {
  async listEvents(filters) {
    return eventRepository.list(filters);
  },

  async getEventById(eventId) {
    const cached = eventMetadataCache.get(eventId);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }

    const event = await eventRepository.findById(eventId);
    if (!event) {
      throw new ApiError(404, 'Event not found', 'EVENT_NOT_FOUND');
    }

    eventMetadataCache.set(eventId, {
      data: event,
      expiresAt: Date.now() + EVENT_CACHE_TTL_MS,
    });
    return event;
  },

  async invalidateEventCache(eventId) {
    eventMetadataCache.delete(eventId);
  },

  async getEventSeats(eventId, queryOptions) {
    const event = await this.getEventById(eventId);
    const result = await seatRepository.findByEventId(eventId, {
      ...queryOptions,
      now: new Date(),
    });

    return {
      eventId: event._id.toString(),
      bookingStatus: event.bookingStatus,
      totalSeats: event.totalSeats,
      ...result,
    };
  },
};
