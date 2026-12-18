import { z } from 'zod';
import mongoose from 'mongoose';
import { EVENT_BOOKING_STATUS } from '../models/Event.js';

const objectIdSchema = z
  .string()
  .trim()
  .refine((val) => mongoose.Types.ObjectId.isValid(val), 'Invalid ObjectId');

export const eventIdParamSchema = z.object({
  params: z.object({
    eventId: objectIdSchema,
  }),
});

export const listEventsQuerySchema = z.object({
  query: z.object({
    city: z.string().trim().max(120).optional(),
    bookingStatus: z.enum(Object.values(EVENT_BOOKING_STATUS)).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  }),
});

export const getEventSeatsQuerySchema = z.object({
  params: z.object({
    eventId: objectIdSchema,
  }),
  query: z.object({
    section: z.string().trim().max(60).optional(),
    status: z.enum(['AVAILABLE', 'HELD', 'SOLD']).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(5000).default(1000),
  }),
});

export const createEventSchema = z.object({
  body: z
    .object({
      title: z.string().trim().min(2).max(200),
      description: z.string().trim().min(5).max(5000),
      venue: z.string().trim().min(2).max(200),
      city: z.string().trim().min(2).max(120),
      eventDate: z.coerce.date(),
      bookingStatus: z.enum(Object.values(EVENT_BOOKING_STATUS)).optional(),
      artist: z.string().trim().min(1).max(200).optional(),
      category: z.string().trim().min(1).max(60).optional(),
      startingPrice: z.coerce.number().min(0).optional(),
      posterUrl: z.string().trim().url().max(1000).optional(),
      badge: z.string().trim().max(80).optional(),
      featured: z.boolean().optional(),
      doorsOpen: z.string().trim().max(40).optional(),
      duration: z.string().trim().max(40).optional(),
    })
    .strict(),
});

export const updateEventSchema = z.object({
  params: z.object({
    eventId: objectIdSchema,
  }),
  body: z
    .object({
      title: z.string().trim().min(2).max(200).optional(),
      description: z.string().trim().min(5).max(5000).optional(),
      venue: z.string().trim().min(2).max(200).optional(),
      city: z.string().trim().min(2).max(120).optional(),
      eventDate: z.coerce.date().optional(),
      bookingStatus: z.enum(Object.values(EVENT_BOOKING_STATUS)).optional(),
      artist: z.string().trim().min(1).max(200).optional(),
      category: z.string().trim().min(1).max(60).optional(),
      startingPrice: z.coerce.number().min(0).optional(),
      posterUrl: z.string().trim().url().max(1000).optional(),
      badge: z.string().trim().max(80).optional(),
      featured: z.boolean().optional(),
      doorsOpen: z.string().trim().max(40).optional(),
      duration: z.string().trim().max(40).optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one updatable field is required',
    }),
});

export const generateSeatsSchema = z.object({
  params: z.object({
    eventId: objectIdSchema,
  }),
  body: z
    .object({
      sections: z
        .array(
          z
            .object({
              name: z.string().trim().min(1).max(60),
              rows: z.coerce.number().int().min(1).max(200),
              seatsPerRow: z.coerce.number().int().min(1).max(500),
              price: z.coerce.number().min(0).max(1000000),
            })
            .strict(),
        )
        .min(1)
        .max(50),
    })
    .strict(),
});

export const adminBookingsQuerySchema = z.object({
  query: z.object({
    eventId: objectIdSchema.optional(),
    status: z.enum(['PENDING', 'CONFIRMED', 'EXPIRED', 'FAILED']).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  }),
});
