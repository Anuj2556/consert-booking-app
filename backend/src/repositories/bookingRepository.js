import mongoose from 'mongoose';
import { Booking, BOOKING_STATUS } from '../models/Booking.js';

export const bookingRepository = {
  async create(data, session = null) {
    const [booking] = await Booking.create([data], session ? { session } : {});
    return booking.toJSON();
  },

  async findByHoldId(holdId, session = null) {
    const query = Booking.findOne({ holdId });
    if (session) query.session(session);
    return query.lean().exec();
  },

  async findByUserAndIdempotencyKey(userId, idempotencyKey, session = null) {
    const query = Booking.findOne({
      userId: new mongoose.Types.ObjectId(userId),
      idempotencyKey,
    });
    if (session) query.session(session);
    return query.lean().exec();
  },

  async findById(bookingId) {
    return Booking.findById(bookingId)
      .populate('eventId', 'title venue city eventDate bookingStatus')
      .lean()
      .exec();
  },

  async findByUserId(userId, { page = 1, limit = 20 } = {}) {
    const filter = { userId: new mongoose.Types.ObjectId(userId) };
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      Booking.find(filter)
        .populate('eventId', 'title venue city eventDate bookingStatus')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      Booking.countDocuments(filter),
    ]);

    return {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  },

  async listAll({ eventId, status, page = 1, limit = 20 } = {}) {
    const filter = {};
    if (eventId) filter.eventId = new mongoose.Types.ObjectId(eventId);
    if (status) filter.status = status;

    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      Booking.find(filter)
        .populate('userId', 'name email role')
        .populate('eventId', 'title venue city eventDate')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      Booking.countDocuments(filter),
    ]);

    return {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  },

  async confirmBookingAtomically({ holdId, userId, idempotencyKey, paymentReference, now, session }) {
    return Booking.findOneAndUpdate(
      {
        holdId,
        userId: new mongoose.Types.ObjectId(userId),
        status: BOOKING_STATUS.PENDING,
        expiresAt: { $gt: now },
      },
      {
        $set: {
          status: BOOKING_STATUS.CONFIRMED,
          idempotencyKey,
          paymentReference,
          confirmedAt: now,
        },
      },
      { new: true, session },
    )
      .lean()
      .exec();
  },

  async markExpiredByHoldId(holdId, now, session = null) {
    return Booking.findOneAndUpdate(
      {
        holdId,
        status: BOOKING_STATUS.PENDING,
        expiresAt: { $lte: now },
      },
      {
        $set: { status: BOOKING_STATUS.EXPIRED },
      },
      { new: true, session },
    )
      .lean()
      .exec();
  },

  async markOrphanExpiredBookings(now, limit = 500) {
    const expiredBookings = await Booking.find({
      status: BOOKING_STATUS.PENDING,
      expiresAt: { $lte: now },
    })
      .select('holdId')
      .limit(limit)
      .lean()
      .exec();

    return expiredBookings.map((b) => b.holdId);
  },

  async getEventBookingStats(eventId) {
    const objectEventId = new mongoose.Types.ObjectId(eventId);
    const rows = await Booking.aggregate([
      { $match: { eventId: objectEventId } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' },
        },
      },
    ]);

    const stats = {
      pendingBookings: 0,
      confirmedBookings: 0,
      expiredBookings: 0,
      failedBookings: 0,
      totalConfirmedRevenue: 0,
    };

    for (const row of rows) {
      if (row._id === BOOKING_STATUS.PENDING) stats.pendingBookings = row.count;
      else if (row._id === BOOKING_STATUS.CONFIRMED) {
        stats.confirmedBookings = row.count;
        stats.totalConfirmedRevenue = row.totalAmount;
      } else if (row._id === BOOKING_STATUS.EXPIRED) stats.expiredBookings = row.count;
      else if (row._id === BOOKING_STATUS.FAILED) stats.failedBookings = row.count;
    }

    return stats;
  },
};
