import mongoose from 'mongoose';

export const EVENT_BOOKING_STATUS = Object.freeze({
  UPCOMING: 'UPCOMING',
  OPEN: 'OPEN',
  PAUSED: 'PAUSED',
  CLOSED: 'CLOSED',
});

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },
    venue: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    city: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    eventDate: {
      type: Date,
      required: true,
    },
    bookingStatus: {
      type: String,
      enum: Object.values(EVENT_BOOKING_STATUS),
      default: EVENT_BOOKING_STATUS.OPEN,
    },
    totalSeats: {
      type: Number,
      default: 0,
      min: 0,
    },
    artist: {
      type: String,
      trim: true,
      maxlength: 200,
    },
    category: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 60,
    },
    startingPrice: {
      type: Number,
      min: 0,
    },
    posterUrl: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    badge: {
      type: String,
      trim: true,
      maxlength: 80,
    },
    featured: {
      type: Boolean,
      default: false,
    },
    doorsOpen: {
      type: String,
      trim: true,
      maxlength: 40,
    },
    duration: {
      type: String,
      trim: true,
      maxlength: 40,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  },
);

eventSchema.index({ bookingStatus: 1, eventDate: 1 });
eventSchema.index({ city: 1, eventDate: 1 });

export const Event = mongoose.model('Event', eventSchema);
