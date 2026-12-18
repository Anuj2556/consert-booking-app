import { adminService } from '../services/adminService.js';
import { eventService } from '../services/eventService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const adminController = {
  async createEvent(req, res, next) {
    try {
      const event = await adminService.createEvent(req.validated.body);
      return sendSuccess(res, {
        statusCode: 201,
        message: 'Event created successfully',
        data: { event },
      });
    } catch (err) {
      return next(err);
    }
  },

  async updateEvent(req, res, next) {
    try {
      const { eventId } = req.validated.params;
      const event = await adminService.updateEvent(eventId, req.validated.body);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Event updated successfully',
        data: { event },
      });
    } catch (err) {
      return next(err);
    }
  },

  async listEvents(req, res, next) {
    try {
      const result = await eventService.listEvents(req.validated.query);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Events retrieved successfully',
        data: result,
      });
    } catch (err) {
      return next(err);
    }
  },

  async generateSeats(req, res, next) {
    try {
      const { eventId } = req.validated.params;
      const { sections } = req.validated.body;
      const result = await adminService.generateSeats(eventId, sections);
      return sendSuccess(res, {
        statusCode: 201,
        message: 'Seats generated successfully',
        data: result,
      });
    } catch (err) {
      return next(err);
    }
  },

  async listBookings(req, res, next) {
    try {
      const result = await adminService.listBookings(req.validated.query);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Bookings retrieved successfully',
        data: result,
      });
    } catch (err) {
      return next(err);
    }
  },

  async getEventStatistics(req, res, next) {
    try {
      const { eventId } = req.validated.params;
      const statistics = await adminService.getEventStatistics(eventId);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Event statistics retrieved successfully',
        data: statistics,
      });
    } catch (err) {
      return next(err);
    }
  },
};
