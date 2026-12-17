import { useCallback, useEffect, useState } from 'react';
import { ApiClientError, readingsApi, reportsApi } from '../services/api';
import type { GlucoseReport, Reading } from '../types/index';

interface DashboardDataState {
  dailyReport: GlucoseReport | null;
  mtdReport: GlucoseReport | null;
  recentReadings: Reading[];
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export function useDashboardData(selectedDate: string): DashboardDataState {
  const [dailyReport, setDailyReport] = useState<GlucoseReport | null>(null);
  const [mtdReport, setMtdReport] = useState<GlucoseReport | null>(null);
  const [recentReadings, setRecentReadings] = useState<Reading[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAll = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const [daily, mtd, recent] = await Promise.all([
        reportsApi.daily(selectedDate),
        reportsApi.monthToDate(selectedDate),
        readingsApi.list({ page: 1, limit: 8 }),
      ]);
      setDailyReport(daily);
      setMtdReport(mtd);
      setRecentReadings(recent.readings);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Unable to load your dashboard readings right now.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  return {
    dailyReport,
    mtdReport,
    recentReadings,
    isLoading,
    error,
    refresh: fetchAll,
  };
}
