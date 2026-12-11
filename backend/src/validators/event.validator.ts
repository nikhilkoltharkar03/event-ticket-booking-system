import { z } from 'zod';

const dateStringSchema = z
  .string()
  .trim()
  .min(1, 'Valid dateTime is required')
  .refine((val) => !Number.isNaN(Date.parse(val)), 'Invalid dateTime format')
  .transform((val) => new Date(val));

const optionalQueryDateSchema = z.preprocess(
  (val) => (val === '' ? undefined : val),
  dateStringSchema.optional(),
);

const optionalQueryPriceSchema = z.preprocess(
  (val) => (val === '' ? undefined : val),
  z.coerce
    .number({ invalid_type_error: 'Price filter must be a valid number' })
    .finite()
    .min(0, 'Price filter cannot be negative')
    .optional(),
);

const optionalTrimmedStringSchema = z.preprocess(
  (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
  z.string().trim().optional(),
);

export const createEventSchema = z.object({
  eventCode: z.string().trim().min(1, 'eventCode is required').max(40),
  name: z.string().trim().min(1, 'name is required').max(150),
  venue: z.string().trim().min(1, 'venue is required').max(150),
  category: z.string().trim().min(1, 'category is required').max(60),
  dateTime: dateStringSchema,
  ticketPrice: z
    .number({ invalid_type_error: 'ticketPrice must be a number' })
    .finite()
    .min(0, 'ticketPrice cannot be negative'),
  seatsAvailable: z
    .number({ invalid_type_error: 'seatsAvailable must be a number' })
    .int('seatsAvailable must be a whole number')
    .min(0, 'seatsAvailable cannot be negative'),
});

export const updateEventSchema = createEventSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update an event',
  });

export const addSeatsSchema = z.object({
  seats: z
    .number({ invalid_type_error: 'seats must be a number' })
    .int('seats must be a whole number')
    .min(1, 'seats must be at least 1'),
});

export const searchEventsQuerySchema = z.object({
  name: optionalTrimmedStringSchema,
  venue: optionalTrimmedStringSchema,
  category: optionalTrimmedStringSchema,
  startDate: optionalQueryDateSchema,
  endDate: optionalQueryDateSchema,
  minPrice: optionalQueryPriceSchema,
  maxPrice: optionalQueryPriceSchema,
  includePast: z.enum(['true', 'false']).optional(),
});

export type SearchEventsQuery = z.infer<typeof searchEventsQuerySchema>;
