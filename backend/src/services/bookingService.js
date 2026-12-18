import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { ApiError } from '../utils/apiError.js';
import { eventRepository } from '../repositories/eventRepository.js';
import { seatRepository } from '../repositories/seatRepository.js';
import { bookingRepository } from '../repositories/bookingRepository.js';
import { EVENT_BOOKING_STATUS } from '../models/Event.js';
import { BOOKING_STATUS } from '../models/Booking.js';
import { paymentService } from './paymentService.js';
import { publishSeatStatusUpdate } from '../sockets/seatSocket.js';
import { logger } from '../utils/logger.js';

const MAX_TX_RETRIES = 3;

function isTransientTxError(err) {
  return (
    err?.hasErrorLabel?.('TransientTransactionError') ||
    err?.code === 112 ||
    err?.codeName === 'WriteConflict'
  );
}

async function runInTransaction(work) {
  let attempt = 0;
  while (true) {
    attempt += 1;
    const session = await mongoose.startSession();
    try {
      session.startTransaction({
        readConcern: { level: 'snapshot' },
        writeConcern: { w: 'majority' },
      });

      const result = await work(session);
      await session.commitTransaction();
      return result;
    } catch (err) {
      if (session.inTransaction()) {
        await session.abortTransaction();
      }

      if (isTransientTxError(err) && attempt < MAX_TX_RETRIES) {
        await new Promise((resolve) => setTimeout(resolve, 15 * attempt + Math.random() * 20));
        continue;
      }

      throw err;
    } finally {
      await session.endSession();
    }
  }
}

export const bookingService = {
  async holdSeats({ userId, eventId, seatIds }) {
    if (seatIds.length > env.maxSeatsPerBooking) {
      throw new ApiError(
        400,
        `You can hold at most ${env.maxSeatsPerBooking} seats per booking`,
        'MAX_SEATS_EXCEEDED',
      );
    }

    const event = await eventRepository.findById(eventId);
    if (!event) {
      throw new ApiError(404, 'Event not found', 'EVENT_NOT_FOUND');
    }

    if (event.bookingStatus !== EVENT_BOOKING_STATUS.OPEN) {
      throw new ApiError(400, 'Bookings are not currently open for this event', 'BOOKING_NOT_OPEN');
    }

    const result = await runInTransaction(async (session) => {
      const now = new Date();
      const expiresAt = new Date(now.getTime() + env.holdDurationSeconds * 1000);
      const holdId = `hold_${crypto.randomUUID()}`;

      const { claimed, seats } = await seatRepository.claimSeatsAtomically({
        eventId,
        seatIds,
        holdId,
        userId,
        expiresAt,
        now,
        session,
      });

      if (!claimed) {
        throw new ApiError(
          409,
          'One or more selected seats are unavailable or already held',
          'SEATS_UNAVAILABLE',
        );
      }

      const bookedSeats = seats.map((seat) => ({
        seatId: seat._id,
        section: seat.section,
        row: seat.row,
        seatNumber: seat.seatNumber,
        price: seat.price,
      }));

      const totalAmount = bookedSeats.reduce((sum, s) => sum + s.price, 0);

      const booking = await bookingRepository.create(
        {
          userId: new mongoose.Types.ObjectId(userId),
          eventId: new mongoose.Types.ObjectId(eventId),
          holdId,
          seats: bookedSeats,
          totalAmount,
          status: BOOKING_STATUS.PENDING,
          expiresAt,
        },
        session,
      );

      return {
        bookingId: booking._id.toString(),
        holdId,
        eventId: event._id.toString(),
        seats: seats.map((seat) => ({
          seatId: seat._id.toString(),
          section: seat.section,
          row: seat.row,
          seatNumber: seat.seatNumber,
          price: seat.price,
          status: seat.status,
          holdExpiresAt: seat.holdExpiresAt,
        })),
        totalAmount,
        expiresAt,
      };
    });

    await publishSeatStatusUpdate({
      eventId,
      eventType: 'SEATS_HELD',
      seats: result.seats,
    });

    logger.info('Seats held successfully', {
      userId,
      eventId,
      holdId: result.holdId,
      seatCount: result.seats.length,
      totalAmount: result.totalAmount,
    });

    return result;
  },

  async checkout({ userId, holdId, idempotencyKey, demoPaymentMethod }) {
    const existingByIdem = await bookingRepository.findByUserAndIdempotencyKey(userId, idempotencyKey);
    if (existingByIdem) {
      if (existingByIdem.holdId !== holdId) {
        throw new ApiError(
          409,
          'Idempotency key has already been used for a different hold',
          'IDEMPOTENCY_KEY_CONFLICT',
        );
      }
      if (existingByIdem.status === BOOKING_STATUS.CONFIRMED) {
        return { booking: existingByIdem, idempotentReplay: true };
      }
    }

    const booking = await bookingRepository.findByHoldId(holdId);
    if (!booking) {
      throw new ApiError(404, 'Seat hold not found', 'HOLD_NOT_FOUND');
    }

    if (booking.userId.toString() !== userId) {
      throw new ApiError(403, 'You do not own this seat hold', 'FORBIDDEN');
    }

    if (booking.status === BOOKING_STATUS.CONFIRMED) {
      if (booking.idempotencyKey === idempotencyKey) {
        return { booking, idempotentReplay: true };
      }
      throw new ApiError(409, 'This hold has already been confirmed', 'HOLD_ALREADY_CONFIRMED');
    }

    if (booking.status !== BOOKING_STATUS.PENDING) {
      throw new ApiError(409, `Cannot checkout booking with status ${booking.status}`, 'HOLD_NOT_ACTIVE');
    }

    const nowPrePayment = new Date();
    if (booking.expiresAt <= nowPrePayment) {
      throw new ApiError(409, 'Seat hold has expired', 'HOLD_EXPIRED');
    }

    // Amount is always derived from server-persisted booking/seat records
    const serverAmount = booking.seats.reduce((sum, s) => sum + s.price, 0);

    const paymentResult = await paymentService.processDemoPayment({
      amount: serverAmount,
      demoPaymentMethod,
      holdId,
      idempotencyKey,
    });

    if (!paymentResult.success) {
      // Policy: Retain the hold until its expiry so the user may retry before holdExpiresAt.
      throw new ApiError(402, paymentResult.message, paymentResult.failureCode);
    }

    let finalized;
    try {
      finalized = await runInTransaction(async (session) => {
        const now = new Date();

        const txIdem = await bookingRepository.findByUserAndIdempotencyKey(
          userId,
          idempotencyKey,
          session,
        );
        if (txIdem) {
          if (txIdem.holdId !== holdId) {
            throw new ApiError(
              409,
              'Idempotency key has already been used for a different hold',
              'IDEMPOTENCY_KEY_CONFLICT',
            );
          }
          if (txIdem.status === BOOKING_STATUS.CONFIRMED) {
            return { booking: txIdem, idempotentReplay: true, updatedSeats: [] };
          }
        }

        const currentBooking = await bookingRepository.findByHoldId(holdId, session);
        if (!currentBooking || currentBooking.status !== BOOKING_STATUS.PENDING) {
          if (currentBooking?.status === BOOKING_STATUS.CONFIRMED) {
            if (currentBooking.idempotencyKey === idempotencyKey) {
              return { booking: currentBooking, idempotentReplay: true, updatedSeats: [] };
            }
            throw new ApiError(409, 'This hold has already been confirmed', 'HOLD_ALREADY_CONFIRMED');
          }
          throw new ApiError(409, 'Hold is no longer active', 'HOLD_NOT_ACTIVE');
        }

        if (currentBooking.expiresAt <= now) {
          throw new ApiError(
            409,
            'Seat hold expired during checkout; payment was not finalized',
            'HOLD_EXPIRED',
          );
        }

        const seatIds = currentBooking.seats.map((s) => s.seatId.toString());
        const seatsFinalized = await seatRepository.finalizeHeldSeatsToSold({
          holdId,
          userId,
          seatIds,
          now,
          session,
        });

        if (!seatsFinalized) {
          throw new ApiError(
            409,
            'Seat hold expired or seats are no longer held by this session',
            'HOLD_EXPIRED',
          );
        }

        const confirmedBooking = await bookingRepository.confirmBookingAtomically({
          holdId,
          userId,
          idempotencyKey,
          paymentReference: paymentResult.paymentReference,
          now,
          session,
        });

        if (!confirmedBooking) {
          throw new ApiError(
            409,
            'Unable to confirm booking; hold may have expired',
            'CHECKOUT_CONFLICT',
          );
        }

        const updatedSeats = currentBooking.seats.map((s) => ({
          seatId: s.seatId.toString(),
          section: s.section,
          row: s.row,
          seatNumber: s.seatNumber,
          status: 'SOLD',
          holdExpiresAt: null,
        }));

        return { booking: confirmedBooking, idempotentReplay: false, updatedSeats };
      });
    } catch (err) {
      if (err?.code === 11000) {
        const replayed = await bookingRepository.findByUserAndIdempotencyKey(userId, idempotencyKey);
        if (replayed && replayed.holdId === holdId && replayed.status === BOOKING_STATUS.CONFIRMED) {
          return { booking: replayed, idempotentReplay: true };
        }
        throw new ApiError(409, 'Duplicate checkout request detected', 'DUPLICATE_CHECKOUT');
      }
      throw err;
    }

    if (!finalized.idempotentReplay && finalized.updatedSeats.length > 0) {
      await publishSeatStatusUpdate({
        eventId: booking.eventId.toString(),
        eventType: 'SEATS_SOLD',
        seats: finalized.updatedSeats,
      });

      logger.info('Booking confirmed', {
        userId,
        bookingId: finalized.booking._id.toString(),
        holdId,
        paymentReference: finalized.booking.paymentReference,
        totalAmount: finalized.booking.totalAmount,
      });
    }

    return {
      booking: finalized.booking,
      idempotentReplay: finalized.idempotentReplay,
    };
  },

  async getMyBookings(userId, pagination) {
    return bookingRepository.findByUserId(userId, pagination);
  },

  async getBookingById({ bookingId, requesterId, requesterRole }) {
    const booking = await bookingRepository.findById(bookingId);
    if (!booking) {
      throw new ApiError(404, 'Booking not found', 'BOOKING_NOT_FOUND');
    }

    if (requesterRole !== 'admin' && booking.userId.toString() !== requesterId) {
      throw new ApiError(403, 'You do not have permission to view this booking', 'FORBIDDEN');
    }

    return booking;
  },
};
