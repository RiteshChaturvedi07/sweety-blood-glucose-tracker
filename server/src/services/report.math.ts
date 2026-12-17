import { SLOT_ORDER, type ReadingSlotKey } from '../utils/slots.ts';

export interface ReportSummary {
  count: number;
  highest: number | null;
  lowest: number | null;
  average: number | null;
}

export interface SerializedReading {
  id: string;
  date: string;
  slot: ReadingSlotKey;
  value: number;
  createdAt: string;
  updatedAt: string;
}

export interface DailyTrendPoint {
  date: string;
  average: number;
  highest: number;
  lowest: number;
  count: number;
}

export function roundToOneDecimal(value: number): number {
  return Math.round((value + Number.EPSILON) * 10) / 10;
}

export function computeSummaryFromAggregate(agg: {
  count: number;
  max: number | null;
  min: number | null;
  avg: number | null;
}): ReportSummary {
  if (agg.count === 0 || agg.max === null || agg.min === null || agg.avg === null) {
    return {
      count: 0,
      highest: null,
      lowest: null,
      average: null,
    };
  }

  return {
    count: agg.count,
    highest: agg.max,
    lowest: agg.min,
    average: roundToOneDecimal(agg.avg),
  };
}

export function computeSummaryFromValues(values: number[]): ReportSummary {
  if (values.length === 0) {
    return {
      count: 0,
      highest: null,
      lowest: null,
      average: null,
    };
  }

  let highest = values[0];
  let lowest = values[0];
  let sum = 0;

  for (const val of values) {
    if (val > highest) highest = val;
    if (val < lowest) lowest = val;
    sum += val;
  }

  return {
    count: values.length,
    highest,
    lowest,
    average: roundToOneDecimal(sum / values.length),
  };
}

export function sortReadingsChronologically<T extends { date: string; slot: ReadingSlotKey }>(
  readings: T[],
  dateDirection: 'asc' | 'desc' = 'asc',
): T[] {
  return [...readings].sort((a, b) => {
    if (a.date !== b.date) {
      return dateDirection === 'asc'
        ? a.date.localeCompare(b.date)
        : b.date.localeCompare(a.date);
    }
    return SLOT_ORDER[a.slot] - SLOT_ORDER[b.slot];
  });
}

/**
 * Groups real database readings by calendar date without fabricating or
 * interpolating missing dates.
 */
export function buildDailyTrend(
  readings: Array<{ date: string; value: number }>,
): DailyTrendPoint[] {
  const byDate = new Map<string, number[]>();

  for (const reading of readings) {
    const existing = byDate.get(reading.date);
    if (existing) {
      existing.push(reading.value);
    } else {
      byDate.set(reading.date, [reading.value]);
    }
  }

  return Array.from(byDate.entries())
    .sort(([dateA], [dateB]) => dateA.localeCompare(dateB))
    .map(([date, values]) => {
      const summary = computeSummaryFromValues(values);
      return {
        date,
        average: summary.average ?? 0,
        highest: summary.highest ?? 0,
        lowest: summary.lowest ?? 0,
        count: summary.count,
      };
    });
}
