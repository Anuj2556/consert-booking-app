import { eventService } from '../services/eventService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const eventController = {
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

  async getEvent(req, res, next) {
    try {
      const { eventId } = req.validated.params;
      const event = await eventService.getEventById(eventId);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Event retrieved successfully',
        data: { event },
      });
    } catch (err) {
      return next(err);
    }
  },

  async getEventSeats(req, res, next) {
    try {
      const { eventId } = req.validated.params;
      const result = await eventService.getEventSeats(eventId, req.validated.query);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Seats retrieved successfully',
        data: result,
      });
    } catch (err) {
      return next(err);
    }
  },
};
