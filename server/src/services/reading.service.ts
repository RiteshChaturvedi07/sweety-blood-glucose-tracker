import { Prisma, type Reading } from '@prisma/client';
import {
  formatUtcDateToString,
  isFutureDateString,
  parseCalendarDateToUtc,
} from '../utils/date.ts';
import { getEnvConfig } from '../utils/env.ts';
import { badRequest, conflict, notFound } from '../utils/errors.ts';
import { getPrismaClient } from '../utils/prisma.ts';
import {
  getDuplicateSlotMessage,
  MAX_READINGS_PER_DAY,
  type ReadingSlotKey,
} from '../utils/slots.ts';
import {
  FUTURE_DATE_MESSAGE,
  MAX_DAILY_READINGS_MESSAGE,
  type CreateReadingInput,
  type ListReadingsQuery,
  type UpdateReadingInput,
} from '../validators/reading.validator.ts';
import { sortReadingsChronologically, type SerializedReading } from './report.math.ts';

export function serializeReading(reading: Reading): SerializedReading {
  return {
    id: reading.id,
    date: formatUtcDateToString(reading.date),
    slot: reading.slot as ReadingSlotKey,
    value: reading.value,
    createdAt: reading.createdAt.toISOString(),
    updatedAt: reading.updatedAt.toISOString(),
  };
}

function assertNotFutureDate(dateStr: string): void {
  const { appTimezone } = getEnvConfig();
  if (isFutureDateString(dateStr, appTimezone)) {
    throw badRequest(FUTURE_DATE_MESSAGE, { date: FUTURE_DATE_MESSAGE });
  }
}

/**
 * Validation precedence (documented in README):
 * 1. Schema validation (required value, integer 40-600, valid date & slot).
 * 2. Future date rejection in APP_TIMEZONE.
 * 3. Daily maximum (4 readings/day) checked BEFORE duplicate slot so that
 *    attempting to add to a completely full day always returns
 *    "You can add only 4 readings per day."
 * 4. Duplicate slot check returning "You already have a/an <Slot> reading for this date."
 */
async function enforceDailySlotRules(
  userId: string,
  dateUtc: Date,
  slot: ReadingSlotKey,
  excludeReadingId?: string,
): Promise<void> {
  const prisma = getPrismaClient();

  const existingForDate = await prisma.reading.findMany({
    where: {
      userId,
      date: dateUtc,
      ...(excludeReadingId ? { id: { not: excludeReadingId } } : {}),
    },
    select: { id: true, slot: true },
  });

  if (existingForDate.length >= MAX_READINGS_PER_DAY) {
    throw conflict(MAX_DAILY_READINGS_MESSAGE, 'DAILY_LIMIT_EXCEEDED');
  }

  const hasDuplicateSlot = existingForDate.some((r) => r.slot === slot);
  if (hasDuplicateSlot) {
    throw conflict(getDuplicateSlotMessage(slot), 'DUPLICATE_SLOT');
  }
}

async function resolveUniqueConflictError(
  userId: string,
  dateUtc: Date,
  slot: ReadingSlotKey,
  excludeReadingId?: string,
): Promise<never> {
  const prisma = getPrismaClient();
  const count = await prisma.reading.count({
    where: {
      userId,
      date: dateUtc,
      ...(excludeReadingId ? { id: { not: excludeReadingId } } : {}),
    },
  });

  if (count >= MAX_READINGS_PER_DAY) {
    throw conflict(MAX_DAILY_READINGS_MESSAGE, 'DAILY_LIMIT_EXCEEDED');
  }
  throw conflict(getDuplicateSlotMessage(slot), 'DUPLICATE_SLOT');
}

export async function listReadings(userId: string, query: ListReadingsQuery) {
  const prisma = getPrismaClient();

  if (query.startDate && query.endDate && query.startDate > query.endDate) {
    throw badRequest('Start date cannot be after end date.', {
      startDate: 'Start date cannot be after end date.',
    });
  }

  const where: Prisma.ReadingWhereInput = { userId };

  if (query.date) {
    where.date = parseCalendarDateToUtc(query.date);
  } else if (query.startDate || query.endDate) {
    where.date = {
      ...(query.startDate ? { gte: parseCalendarDateToUtc(query.startDate) } : {}),
      ...(query.endDate ? { lte: parseCalendarDateToUtc(query.endDate) } : {}),
    };
  }

  if (query.slot) {
    where.slot = query.slot;
  }

  const skip = (query.page - 1) * query.limit;

  const [total, rows] = await Promise.all([
    prisma.reading.count({ where }),
    prisma.reading.findMany({
      where,
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
      skip,
      take: query.limit,
    }),
  ]);

  let readings = rows.map(serializeReading);

  // For single-day fetches, return slots in chronological order
  if (query.date) {
    readings = sortReadingsChronologically(readings, 'asc');
  }

  const totalPages = total === 0 ? 0 : Math.ceil(total / query.limit);

  return {
    readings,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages,
      hasNextPage: query.page < totalPages,
      hasPrevPage: query.page > 1,
    },
  };
}

export async function getReadingById(userId: string, id: string): Promise<SerializedReading> {
  const prisma = getPrismaClient();

  const reading = await prisma.reading.findFirst({
    where: { id, userId },
  });

  if (!reading) {
    throw notFound('Reading not found.');
  }

  return serializeReading(reading);
}

export async function createReading(
  userId: string,
  input: CreateReadingInput,
): Promise<SerializedReading> {
  assertNotFutureDate(input.date);

  const prisma = getPrismaClient();
  const dateUtc = parseCalendarDateToUtc(input.date);

  await enforceDailySlotRules(userId, dateUtc, input.slot);

  try {
    const created = await prisma.reading.create({
      data: {
        userId,
        date: dateUtc,
        slot: input.slot,
        value: input.value,
      },
    });
    return serializeReading(created);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return resolveUniqueConflictError(userId, dateUtc, input.slot);
    }
    throw error;
  }
}

export async function updateReading(
  userId: string,
  id: string,
  input: UpdateReadingInput,
): Promise<SerializedReading> {
  const prisma = getPrismaClient();

  const existing = await prisma.reading.findFirst({
    where: { id, userId },
  });

  if (!existing) {
    throw notFound('Reading not found.');
  }

  const targetDateStr = input.date ?? formatUtcDateToString(existing.date);
  const targetSlot = (input.slot ?? existing.slot) as ReadingSlotKey;
  const targetValue = input.value ?? existing.value;

  assertNotFutureDate(targetDateStr);

  const targetDateUtc = parseCalendarDateToUtc(targetDateStr);

  await enforceDailySlotRules(userId, targetDateUtc, targetSlot, existing.id);

  try {
    const updated = await prisma.reading.update({
      where: { id: existing.id },
      data: {
        date: targetDateUtc,
        slot: targetSlot,
        value: targetValue,
      },
    });
    return serializeReading(updated);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return resolveUniqueConflictError(userId, targetDateUtc, targetSlot, existing.id);
    }
    throw error;
  }
}

export async function deleteReading(userId: string, id: string): Promise<void> {
  const prisma = getPrismaClient();

  const result = await prisma.reading.deleteMany({
    where: { id, userId },
  });

  if (result.count === 0) {
    throw notFound('Reading not found.');
  }
}
