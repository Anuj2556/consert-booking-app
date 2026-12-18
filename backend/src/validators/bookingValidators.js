import { z } from 'zod';
import mongoose from 'mongoose';
import { env } from '../config/env.js';

const objectIdSchema = z
  .string()
  .trim()
  .refine((val) => mongoose.Types.ObjectId.isValid(val), 'Invalid ObjectId');

export const holdSeatsSchema = z.object({
  body: z
    .object({
      eventId: objectIdSchema,
      seatIds: z
        .array(objectIdSchema)
        .min(1, 'At least one seat must be selected')
        .max(env.maxSeatsPerBooking, `Maximum ${env.maxSeatsPerBooking} seats allowed per booking`)
        .refine((ids) => new Set(ids).size === ids.length, 'Duplicate seat IDs are not allowed'),
    })
    .strict(),
});

export const checkoutSchema = z.object({
  body: z
    .object({
      holdId: z.string().trim().min(8).max(128),
      idempotencyKey: z.string().trim().min(8).max(128),
      demoPaymentMethod: z.enum(['CARD_SUCCESS', 'UPI_SUCCESS', 'WALLET_SUCCESS', 'CARD_DECLINED']),
    })
    .strict(),
});

export const bookingIdParamSchema = z.object({
  params: z.object({
    bookingId: objectIdSchema,
  }),
});

export const myBookingsQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  }),
});
