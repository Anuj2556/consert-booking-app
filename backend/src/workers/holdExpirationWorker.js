import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { bookingRepository } from '../repositories/bookingRepository.js';
import { seatRepository } from '../repositories/seatRepository.js';
import { publishSeatStatusUpdate } from '../sockets/seatSocket.js';
import { logger } from '../utils/logger.js';

let workerTimer = null;
let isCycleRunning = false;

async function releaseSingleExpiredHold(holdId, now) {
  const session = await mongoose.startSession();
  try {
    session.startTransaction({
      readConcern: { level: 'snapshot' },
      writeConcern: { w: 'majority' },
    });

    const releasedSeats = await seatRepository.releaseExpiredSeatsByHoldId(holdId, now, session);
    await bookingRepository.markExpiredByHoldId(holdId, now, session);

    await session.commitTransaction();
    return releasedSeats;
  } catch (err) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    logger.warn('Failed to release expired hold in transaction', {
      holdId,
      error: err.message,
    });
    return [];
  } finally {
    await session.endSession();
  }
}

export async function releaseExpiredHoldsOnce() {
  const now = new Date();
  const [expiredSeatBatch, expiredBookingHoldIds] = await Promise.all([
    seatRepository.findExpiredHoldsBatch(now, 500),
    bookingRepository.markOrphanExpiredBookings(now, 500),
  ]);

  const holdIds = new Set(expiredBookingHoldIds);
  for (const seat of expiredSeatBatch) {
    if (seat.holdId) holdIds.add(seat.holdId);
  }

  if (holdIds.size === 0) {
    return { processedHolds: 0, releasedSeats: 0 };
  }

  let releasedSeatsCount = 0;
  const seatsByEvent = new Map();

  for (const holdId of holdIds) {
    const released = await releaseSingleExpiredHold(holdId, now);
    if (released.length > 0) {
      releasedSeatsCount += released.length;
      for (const seat of released) {
        const eventKey = seat.eventId.toString();
        if (!seatsByEvent.has(eventKey)) {
          seatsByEvent.set(eventKey, []);
        }
        seatsByEvent.get(eventKey).push({
          seatId: seat._id.toString(),
          section: seat.section,
          row: seat.row,
          seatNumber: seat.seatNumber,
          status: 'AVAILABLE',
          holdExpiresAt: null,
        });
      }
    }
  }

  for (const [eventId, seats] of seatsByEvent.entries()) {
    await publishSeatStatusUpdate({
      eventId,
      eventType: 'SEATS_RELEASED',
      seats,
    });
  }

  if (holdIds.size > 0) {
    logger.info('Hold expiration cycle completed', {
      processedHolds: holdIds.size,
      releasedSeats: releasedSeatsCount,
    });
  }

  return {
    processedHolds: holdIds.size,
    releasedSeats: releasedSeatsCount,
  };
}

export function startHoldExpirationWorker() {
  if (workerTimer) return;

  workerTimer = setInterval(async () => {
    if (isCycleRunning) return;
    isCycleRunning = true;
    try {
      await releaseExpiredHoldsOnce();
    } catch (err) {
      logger.error('Hold expiration worker cycle error', { error: err.message });
    } finally {
      isCycleRunning = false;
    }
  }, env.holdCleanupIntervalMs);

  workerTimer.unref?.();
  logger.info('Hold expiration worker started', {
    intervalMs: env.holdCleanupIntervalMs,
  });
}

export function stopHoldExpirationWorker() {
  if (workerTimer) {
    clearInterval(workerTimer);
    workerTimer = null;
  }
}
