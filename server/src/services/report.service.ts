import {
  getDailyRange,
  getMonthToDateRange,
  getPreviousMonthRange,
  getTodayDateString,
  parseCalendarDateToUtc,
} from '../utils/date.ts';
import { getEnvConfig } from '../utils/env.ts';
import { getPrismaClient } from '../utils/prisma.ts';
import { serializeReading } from './reading.service.ts';
import {
  buildDailyTrend,
  computeSummaryFromAggregate,
  sortReadingsChronologically,
  type DailyTrendPoint,
  type ReportSummary,
  type SerializedReading,
} from './report.math.ts';

export type ReportType = 'daily' | 'month-to-date' | 'monthly';

export interface GlucoseReportResponse {
  type: ReportType;
  selectedDate: string;
  startDate: string;
  endDate: string;
  timezone: string;
  summary: ReportSummary;
  dailyTrend: DailyTrendPoint[];
  readings: SerializedReading[];
}

function resolveSelectedDate(dateParam?: string): { selectedDate: string; timezone: string } {
  const { appTimezone } = getEnvConfig();
  const selectedDate = dateParam ?? getTodayDateString(appTimezone);
  return { selectedDate, timezone: appTimezone };
}

async function generateRangeReport(
  userId: string,
  type: ReportType,
  selectedDate: string,
  startDate: string,
  endDate: string,
  timezone: string,
): Promise<GlucoseReportResponse> {
  const prisma = getPrismaClient();

  const where = {
    userId,
    date: {
      gte: parseCalendarDateToUtc(startDate),
      lte: parseCalendarDateToUtc(endDate),
    },
  };

  const [aggregateResult, rows] = await Promise.all([
    prisma.reading.aggregate({
      where,
      _count: { _all: true },
      _max: { value: true },
      _min: { value: true },
      _avg: { value: true },
    }),
    prisma.reading.findMany({
      where,
      orderBy: [{ date: 'asc' }, { createdAt: 'asc' }],
    }),
  ]);

  const summary = computeSummaryFromAggregate({
    count: aggregateResult._count._all,
    max: aggregateResult._max.value,
    min: aggregateResult._min.value,
    avg: aggregateResult._avg.value,
  });

  const serialized = rows.map(serializeReading);
  const readings = sortReadingsChronologically(serialized, 'asc');
  const dailyTrend = buildDailyTrend(readings);

  return {
    type,
    selectedDate,
    startDate,
    endDate,
    timezone,
    summary,
    dailyTrend,
    readings,
  };
}

export async function getDailyReport(
  userId: string,
  dateParam?: string,
): Promise<GlucoseReportResponse> {
  const { selectedDate, timezone } = resolveSelectedDate(dateParam);
  const { startDate, endDate } = getDailyRange(selectedDate);
  return generateRangeReport(userId, 'daily', selectedDate, startDate, endDate, timezone);
}

export async function getMonthToDateReport(
  userId: string,
  dateParam?: string,
): Promise<GlucoseReportResponse> {
  const { selectedDate, timezone } = resolveSelectedDate(dateParam);
  const { startDate, endDate } = getMonthToDateRange(selectedDate);
  return generateRangeReport(userId, 'month-to-date', selectedDate, startDate, endDate, timezone);
}

export async function getPreviousMonthReport(
  userId: string,
  dateParam?: string,
): Promise<GlucoseReportResponse> {
  const { selectedDate, timezone } = resolveSelectedDate(dateParam);
  const { startDate, endDate } = getPreviousMonthRange(selectedDate);
  return generateRangeReport(userId, 'monthly', selectedDate, startDate, endDate, timezone);
}
