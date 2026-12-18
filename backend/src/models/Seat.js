import mongoose from 'mongoose';

export const SEAT_STATUS = Object.freeze({
  AVAILABLE: 'AVAILABLE',
  HELD: 'HELD',
  SOLD: 'SOLD',
});

const seatSchema = new mongoose.Schema(
  {
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
    },
    section: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    row: {
      type: String,
      required: true,
      trim: true,
      maxlength: 20,
    },
    seatNumber: {
      type: Number,
      required: true,
      min: 1,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: Object.values(SEAT_STATUS),
      default: SEAT_STATUS.AVAILABLE,
    },
    holdId: {
      type: String,
      default: null,
    },
    heldBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    holdExpiresAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: false,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  },
);

// Prevent duplicate physical seats within an event
seatSchema.index({ eventId: 1, section: 1, row: 1, seatNumber: 1 }, { unique: true });
// Fast event seat map & availability lookup
seatSchema.index({ eventId: 1, status: 1, holdExpiresAt: 1 });
// Fast lookup by holdId during checkout & expiration
seatSchema.index({ holdId: 1 }, { sparse: true });
// Fast scan for expired holds in background worker
seatSchema.index({ status: 1, holdExpiresAt: 1 });

export const Seat = mongoose.model('Seat', seatSchema);
