import { eventRepository } from '../repositories/eventRepository.js';
import { seatRepository } from '../repositories/seatRepository.js';
import { bookingRepository } from '../repositories/bookingRepository.js';
import { eventService } from './eventService.js';
import { buildSeatDocuments } from '../utils/seatGenerator.js';
import { ApiError } from '../utils/apiError.js';

export const adminService = {
  async createEvent(data) {
    return eventRepository.create(data);
  },

  async updateEvent(eventId, updateData) {
    const updated = await eventRepository.updateById(eventId, updateData);
    if (!updated) {
      throw new ApiError(404, 'Event not found', 'EVENT_NOT_FOUND');
    }
    await eventService.invalidateEventCache(eventId);
    return updated;
  },

  async generateSeats(eventId, sections) {
    const event = await eventRepository.findById(eventId);
    if (!event) {
      throw new ApiError(404, 'Event not found', 'EVENT_NOT_FOUND');
    }

    const totalRequested = sections.reduce((acc, s) => acc + s.rows * s.seatsPerRow, 0);
    if (totalRequested > 100000) {
      throw new ApiError(400, 'Cannot generate more than 100,000 seats in one request', 'SEAT_LIMIT_EXCEEDED');
    }

    const seatDocs = buildSeatDocuments(eventId, sections);
    let insertedCount;
    try {
      insertedCount = await seatRepository.bulkInsertSeats(seatDocs);
    } catch (err) {
      if (err?.code === 11000) {
        throw new ApiError(
          409,
          'One or more seats in the specified sections already exist for this event',
          'DUPLICATE_SEATS',
        );
      }
      throw err;
    }

    const updatedEvent = await eventRepository.incrementTotalSeats(eventId, insertedCount);
    await eventService.invalidateEventCache(eventId);

    return {
      eventId,
      generatedSeats: insertedCount,
      totalSeats: updatedEvent?.totalSeats ?? event.totalSeats + insertedCount,
    };
  },

  async listBookings(filters) {
    return bookingRepository.listAll(filters);
  },

  async getEventStatistics(eventId) {
    const event = await eventRepository.findById(eventId);
    if (!event) {
      throw new ApiError(404, 'Event not found', 'EVENT_NOT_FOUND');
    }

    const [seatStats, bookingStats] = await Promise.all([
      seatRepository.getEventSeatStats(eventId, new Date()),
      bookingRepository.getEventBookingStats(eventId),
    ]);

    return {
      event: {
        id: event._id.toString(),
        title: event.title,
        venue: event.venue,
        city: event.city,
        eventDate: event.eventDate,
        bookingStatus: event.bookingStatus,
      },
      seats: seatStats,
      bookings: bookingStats,
    };
  },
};
