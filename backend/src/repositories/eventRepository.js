import { Event } from '../models/Event.js';

export const eventRepository = {
  async create(data) {
    const event = await Event.create(data);
    return event.toJSON();
  },

  async updateById(eventId, updateData) {
    return Event.findByIdAndUpdate(
      eventId,
      { $set: updateData },
      { new: true, runValidators: true },
    )
      .lean()
      .exec();
  },

  async findById(eventId) {
    return Event.findById(eventId).lean().exec();
  },

  async list({ city, bookingStatus, page = 1, limit = 20 }) {
    const filter = {};
    if (city) {
      filter.city = new RegExp(`^${city.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
    }
    if (bookingStatus) {
      filter.bookingStatus = bookingStatus;
    }

    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      Event.find(filter)
        .sort({ eventDate: 1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      Event.countDocuments(filter),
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

  async incrementTotalSeats(eventId, delta, session = null) {
    return Event.findByIdAndUpdate(
      eventId,
      { $inc: { totalSeats: delta } },
      { new: true, session },
    )
      .lean()
      .exec();
  },
};
