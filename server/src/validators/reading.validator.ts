import { z } from 'zod';
import { isValidDateString } from '../utils/date.ts';
import {
  MAX_GLUCOSE_VALUE,
  MIN_GLUCOSE_VALUE,
  READING_SLOTS,
  type ReadingSlotKey,
} from '../utils/slots.ts';

export const MISSING_VALUE_MESSAGE = 'Please enter a glucose value.';
export const RANGE_VALUE_MESSAGE = 'Value must be between 40 and 600 mg/dl.';
export const MAX_DAILY_READINGS_MESSAGE = 'You can add only 4 readings per day.';
export const FUTURE_DATE_MESSAGE = 'Date cannot be in the future.';

const uuidSchema = z.string().uuid('Invalid reading ID.');

export const readingDateSchema = z
  .string({ error: 'Please select a valid date.' })
  .trim()
  .min(1, 'Please select a valid date.')
  .refine(isValidDateString, 'Please enter a valid date in YYYY-MM-DD format.');

export const readingSlotSchema = z.enum(READING_SLOTS, {
  error: 'Please select a valid reading time slot.',
});

export const glucoseValueSchema = z.preprocess(
  (raw) => {
    if (raw === undefined || raw === null) {
      return undefined;
    }
    if (typeof raw === 'string') {
      const trimmed = raw.trim();
      if (trimmed === '') {
        return undefined;
      }
      const parsed = Number(trimmed);
      return Number.isNaN(parsed) ? 'INVALID_NUMBER' : parsed;
    }
    if (typeof raw === 'number') {
      return Number.isNaN(raw) ? 'INVALID_NUMBER' : raw;
    }
    return 'INVALID_NUMBER';
  },
  z
    .union([z.number(), z.undefined(), z.literal('INVALID_NUMBER')])
    .superRefine((val, ctx) => {
      if (val === undefined) {
        ctx.addIssue({
          code: 'custom',
          message: MISSING_VALUE_MESSAGE,
        });
        return;
      }
      if (
        val === 'INVALID_NUMBER' ||
        typeof val !== 'number' ||
        !Number.isFinite(val) ||
        !Number.isInteger(val) ||
        val < MIN_GLUCOSE_VALUE ||
        val > MAX_GLUCOSE_VALUE
      ) {
        ctx.addIssue({
          code: 'custom',
          message: RANGE_VALUE_MESSAGE,
        });
      }
    })
    .transform((val) => val as number),
);

export const createReadingSchema = z.object({
  date: readingDateSchema,
  slot: readingSlotSchema,
  value: glucoseValueSchema,
});

export const updateReadingSchema = z
  .object({
    date: readingDateSchema.optional(),
    slot: readingSlotSchema.optional(),
    value: glucoseValueSchema.optional(),
  })
  .refine(
    (data) => data.date !== undefined || data.slot !== undefined || data.value !== undefined,
    {
      message: 'Please provide at least one field to update.',
    },
  );

export const readingIdParamSchema = z.object({
  id: uuidSchema,
});

export const listReadingsQuerySchema = z.object({
  date: readingDateSchema.optional(),
  startDate: readingDateSchema.optional(),
  endDate: readingDateSchema.optional(),
  slot: readingSlotSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const reportQuerySchema = z.object({
  date: readingDateSchema.optional(),
});

export type CreateReadingInput = {
  date: string;
  slot: ReadingSlotKey;
  value: number;
};

export type UpdateReadingInput = {
  date?: string;
  slot?: ReadingSlotKey;
  value?: number;
};

export type ListReadingsQuery = z.infer<typeof listReadingsQuerySchema>;
