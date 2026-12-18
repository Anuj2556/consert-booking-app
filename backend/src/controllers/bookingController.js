import { bookingService } from '../services/bookingService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const bookingController = {
  async holdSeats(req, res, next) {
    try {
      const { eventId, seatIds } = req.validated.body;
      const result = await bookingService.holdSeats({
        userId: req.user.id,
        eventId,
        seatIds,
      });
      return sendSuccess(res, {
        statusCode: 201,
        message: 'Seats held successfully',
        data: result,
      });
    } catch (err) {
      return next(err);
    }
  },

  async checkout(req, res, next) {
    try {
      const { holdId, idempotencyKey, demoPaymentMethod } = req.validated.body;
      const result = await bookingService.checkout({
        userId: req.user.id,
        holdId,
        idempotencyKey,
        demoPaymentMethod,
      });
      return sendSuccess(res, {
        statusCode: 200,
        message: result.idempotentReplay
          ? 'Booking already confirmed'
          : 'Booking confirmed successfully',
        data: result,
      });
    } catch (err) {
      return next(err);
    }
  },

  async myBookings(req, res, next) {
    try {
      const result = await bookingService.getMyBookings(req.user.id, req.validated.query);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Bookings retrieved successfully',
        data: result,
      });
    } catch (err) {
      return next(err);
    }
  },

  async getBookingById(req, res, next) {
    try {
      const { bookingId } = req.validated.params;
      const booking = await bookingService.getBookingById({
        bookingId,
        requesterId: req.user.id,
        requesterRole: req.user.role,
      });
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Booking retrieved successfully',
        data: { booking },
      });
    } catch (err) {
      return next(err);
    }
  },
};
