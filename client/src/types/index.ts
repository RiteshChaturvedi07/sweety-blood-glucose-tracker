export type ReadingSlot =
  | 'MORNING_FASTING'
  | 'AFTER_BREAKFAST'
  | 'AFTER_LUNCH'
  | 'AFTER_DINNER';

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface Reading {
  id: string;
  date: string;
  slot: ReadingSlot;
  value: number;
  createdAt: string;
  updatedAt: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface ReadingsListResponse {
  readings: Reading[];
  pagination: PaginationMeta;
}

export interface ReportSummary {
  count: number;
  highest: number | null;
  lowest: number | null;
  average: number | null;
}

export interface DailyTrendPoint {
  date: string;
  average: number;
  highest: number;
  lowest: number;
  count: number;
}

export type ReportType = 'daily' | 'month-to-date' | 'monthly';

export interface GlucoseReport {
  type: ReportType;
  selectedDate: string;
  startDate: string;
  endDate: string;
  timezone: string;
  summary: ReportSummary;
  dailyTrend: DailyTrendPoint[];
  readings: Reading[];
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: Record<string, string>;
  };
}
