import mongoose from 'mongoose';
import { Seat, SEAT_STATUS } from '../models/Seat.js';

const BULK_BATCH_SIZE = 1000;

export const seatRepository = {
  async findByEventId(eventId, { section, status, page = 1, limit = 1000, now = new Date() } = {}) {
    const filter = { eventId: new mongoose.Types.ObjectId(eventId) };
    if (section) {
      filter.section = section;
    }

    if (status === SEAT_STATUS.AVAILABLE) {
      filter.$or = [
        { status: SEAT_STATUS.AVAILABLE },
        { status: SEAT_STATUS.HELD, holdExpiresAt: { $lte: now } },
      ];
    } else if (status === SEAT_STATUS.HELD) {
      filter.status = SEAT_STATUS.HELD;
      filter.holdExpiresAt = { $gt: now };
    } else if (status === SEAT_STATUS.SOLD) {
      filter.status = SEAT_STATUS.SOLD;
    }

    const skip = (page - 1) * limit;
    const [seats, total] = await Promise.all([
      Seat.find(filter)
        .select('_id section row seatNumber price status holdExpiresAt')
        .sort({ section: 1, row: 1, seatNumber: 1 })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      Seat.countDocuments(filter),
    ]);

    const normalized = seats.map((seat) => {
      const isExpiredHold =
        seat.status === SEAT_STATUS.HELD && seat.holdExpiresAt && seat.holdExpiresAt <= now;
      const effectiveStatus = isExpiredHold ? SEAT_STATUS.AVAILABLE : seat.status;
      return {
        seatId: seat._id.toString(),
        section: seat.section,
        row: seat.row,
        seatNumber: seat.seatNumber,
        price: seat.price,
        status: effectiveStatus,
        holdExpiresAt: effectiveStatus === SEAT_STATUS.HELD ? seat.holdExpiresAt : null,
      };
    });

    return {
      seats: normalized,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  },

  async bulkInsertSeats(seatDocs, { ignoreDuplicates = false } = {}) {
    let insertedCount = 0;
    for (let i = 0; i < seatDocs.length; i += BULK_BATCH_SIZE) {
      const batch = seatDocs.slice(i, i + BULK_BATCH_SIZE);
      const ops = batch.map((doc) => ({
        insertOne: { document: doc },
      }));
      try {
        const result = await Seat.bulkWrite(ops, { ordered: false });
        insertedCount += result.insertedCount || batch.length;
      } catch (err) {
        if (ignoreDuplicates && (err?.code === 11000 || err?.writeErrors)) {
          const insertedInBatch = err?.result?.insertedCount ?? err?.insertedCount ?? 0;
          insertedCount += insertedInBatch;
          continue;
        }
        throw err;
      }
    }
    return insertedCount;
  },

  async claimSeatsAtomically({ eventId, seatIds, holdId, userId, expiresAt, now, session }) {
    const objectSeatIds = seatIds.map((id) => new mongoose.Types.ObjectId(id));
    const objectEventId = new mongoose.Types.ObjectId(eventId);
    const objectUserId = new mongoose.Types.ObjectId(userId);

    const updateResult = await Seat.updateMany(
      {
        _id: { $in: objectSeatIds },
        eventId: objectEventId,
        $or: [
          { status: SEAT_STATUS.AVAILABLE },
          { status: SEAT_STATUS.HELD, holdExpiresAt: { $lte: now } },
        ],
      },
      {
        $set: {
          status: SEAT_STATUS.HELD,
          holdId,
          heldBy: objectUserId,
          holdExpiresAt: expiresAt,
        },
      },
      { session },
    );

    if (updateResult.modifiedCount !== objectSeatIds.length) {
      return { claimed: false, seats: [] };
    }

    const seats = await Seat.find({
      _id: { $in: objectSeatIds },
      eventId: objectEventId,
      holdId,
      heldBy: objectUserId,
      status: SEAT_STATUS.HELD,
    })
      .select('_id section row seatNumber price status holdExpiresAt')
      .session(session)
      .lean()
      .exec();

    if (seats.length !== objectSeatIds.length) {
      return { claimed: false, seats: [] };
    }

    return { claimed: true, seats };
  },

  async finalizeHeldSeatsToSold({ holdId, userId, seatIds, now, session }) {
    const objectSeatIds = seatIds.map((id) => new mongoose.Types.ObjectId(id));
    const objectUserId = new mongoose.Types.ObjectId(userId);

    const result = await Seat.updateMany(
      {
        _id: { $in: objectSeatIds },
        holdId,
        heldBy: objectUserId,
        status: SEAT_STATUS.HELD,
        holdExpiresAt: { $gt: now },
      },
      {
        $set: {
          status: SEAT_STATUS.SOLD,
          holdExpiresAt: null,
        },
      },
      { session },
    );

    return result.modifiedCount === objectSeatIds.length;
  },

  async findExpiredHoldsBatch(now, limit = 500) {
    return Seat.find({
      status: SEAT_STATUS.HELD,
      holdExpiresAt: { $lte: now },
      holdId: { $ne: null },
    })
      .select('_id eventId holdId section row seatNumber')
      .limit(limit)
      .lean()
      .exec();
  },

  async releaseExpiredSeatsByHoldId(holdId, now, session = null) {
    const seatsToRelease = await Seat.find({
      holdId,
      status: SEAT_STATUS.HELD,
      holdExpiresAt: { $lte: now },
    })
      .select('_id eventId section row seatNumber')
      .session(session)
      .lean()
      .exec();

    if (seatsToRelease.length === 0) {
      return [];
    }

    const ids = seatsToRelease.map((s) => s._id);
    await Seat.updateMany(
      {
        _id: { $in: ids },
        holdId,
        status: SEAT_STATUS.HELD,
        holdExpiresAt: { $lte: now },
      },
      {
        $set: {
          status: SEAT_STATUS.AVAILABLE,
          holdId: null,
          heldBy: null,
          holdExpiresAt: null,
        },
      },
      { session },
    );

    return seatsToRelease;
  },

  async getEventSeatStats(eventId, now = new Date()) {
    const objectEventId = new mongoose.Types.ObjectId(eventId);
    const rows = await Seat.aggregate([
      { $match: { eventId: objectEventId } },
      {
        $project: {
          section: 1,
          price: 1,
          effectiveStatus: {
            $cond: [
              {
                $and: [
                  { $eq: ['$status', SEAT_STATUS.HELD] },
                  { $lte: ['$holdExpiresAt', now] },
                ],
              },
              SEAT_STATUS.AVAILABLE,
              '$status',
            ],
          },
        },
      },
      {
        $group: {
          _id: { section: '$section', status: '$effectiveStatus' },
          count: { $sum: 1 },
          potentialRevenue: { $sum: '$price' },
        },
      },
    ]);

    const summary = {
      totalSeats: 0,
      availableSeats: 0,
      heldSeats: 0,
      soldSeats: 0,
      confirmedSeatRevenue: 0,
      sections: {},
    };

    for (const row of rows) {
      const { section, status } = row._id;
      if (!summary.sections[section]) {
        summary.sections[section] = {
          available: 0,
          held: 0,
          sold: 0,
          total: 0,
        };
      }
      summary.totalSeats += row.count;
      summary.sections[section].total += row.count;

      if (status === SEAT_STATUS.AVAILABLE) {
        summary.availableSeats += row.count;
        summary.sections[section].available += row.count;
      } else if (status === SEAT_STATUS.HELD) {
        summary.heldSeats += row.count;
        summary.sections[section].held += row.count;
      } else if (status === SEAT_STATUS.SOLD) {
        summary.soldSeats += row.count;
        summary.sections[section].sold += row.count;
        summary.confirmedSeatRevenue += row.potentialRevenue;
      }
    }

    return summary;
  },
};
