import { AlertCircle, Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { DailySlotChart, GlucoseTrendChart } from '../components/GlucoseTrendChart';
import { SummaryStatGrid } from '../components/SummaryStatGrid';
import { ApiClientError, reportsApi } from '../services/api';
import type { GlucoseReport, Reading, ReportType } from '../types/index';
import {
  formatDateRange,
  formatLongDate,
  formatMediumDate,
  getTodayDateString,
  isFutureDateString,
  shiftDateString,
} from '../utils/date';
import { SLOT_LABELS } from '../utils/slots';

const REPORT_TABS: Array<{ id: ReportType; label: string; description: string }> = [
  {
    id: 'daily',
    label: 'Daily',
    description: 'Readings recorded on the selected date only.',
  },
  {
    id: 'month-to-date',
    label: 'Month-to-date',
    description: 'From the first day of the selected month through the selected date, inclusive.',
  },
  {
    id: 'monthly',
    label: 'Previous month',
    description: 'The entire calendar month immediately preceding the selected date’s month.',
  },
];

export function ReportsPage() {
  const todayStr = getTodayDateString();
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [activeTab, setActiveTab] = useState<ReportType>('daily');

  const [report, setReport] = useState<GlucoseReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isToday = selectedDate === todayStr;

  const fetchReport = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      let result: GlucoseReport;
      if (activeTab === 'daily') {
        result = await reportsApi.daily(selectedDate);
      } else if (activeTab === 'month-to-date') {
        result = await reportsApi.monthToDate(selectedDate);
      } else {
        result = await reportsApi.monthly(selectedDate);
      }
      setReport(result);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to load glucose report right now.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [activeTab, selectedDate]);

  useEffect(() => {
    void fetchReport();
  }, [fetchReport]);

  const groupedByDate = useMemo(() => {
    const groups = new Map<string, Reading[]>();
    for (const reading of report?.readings ?? []) {
      const existing = groups.get(reading.date);
      if (existing) {
        existing.push(reading);
      } else {
        groups.set(reading.date, [reading]);
      }
    }
    return Array.from(groups.entries());
  }, [report]);

  const activeTabInfo = REPORT_TABS.find((t) => t.id === activeTab) ?? REPORT_TABS[0];
  const hasData = Boolean(report && report.summary.count > 0);

  return (
    <div className="space-y-6">
      {/* Header & reference date picker */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-[#142D27] dark:text-[#EAF4F0]">
            Glucose reports
          </h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-1">
            Review daily, month-to-date, and previous-month statistics from your recorded readings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
          <button
            type="button"
            onClick={() => setSelectedDate((current) => shiftDateString(current, -1))}
            aria-label="Previous reference date"
            className="h-9 w-9 inline-flex items-center justify-center rounded-xl border border-[#D6E2DC] dark:border-[#2B453C] bg-white dark:bg-[#162621] text-[#142D27] dark:text-[#EAF4F0] hover:bg-[#F5F8F6] dark:hover:bg-[#1D312B] active:scale-[0.97]"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <label htmlFor="report-reference-date" className="sr-only">
            Reference date
          </label>
          <input
            id="report-reference-date"
            type="date"
            value={selectedDate}
            max={todayStr}
            onChange={(e) => {
              if (e.target.value && !isFutureDateString(e.target.value)) {
                setSelectedDate(e.target.value);
              }
            }}
            className="h-9 rounded-xl border border-[#D6E2DC] dark:border-[#2B453C] bg-white dark:bg-[#0E1A16] px-3 text-sm font-medium text-[#142D27] dark:text-[#EAF4F0] tabular-nums focus:border-[#059669] focus:outline-none"
          />

          <button
            type="button"
            disabled={isToday}
            onClick={() =>
              setSelectedDate((current) => {
                const next = shiftDateString(current, 1);
                return next > todayStr ? current : next;
              })
            }
            aria-label="Next reference date"
            className="h-9 w-9 inline-flex items-center justify-center rounded-xl border border-[#D6E2DC] dark:border-[#2B453C] bg-white dark:bg-[#162621] text-[#142D27] dark:text-[#EAF4F0] hover:bg-[#F5F8F6] dark:hover:bg-[#1D312B] disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.97]"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>

          {!isToday && (
            <button
              type="button"
              onClick={() => setSelectedDate(todayStr)}
              className="h-9 rounded-xl border border-[#D6E2DC] dark:border-[#2B453C] px-3 text-xs font-medium text-[#047857] dark:text-[#6EE7B7] hover:bg-[#D1FAE5]/40 dark:hover:bg-[#059669]/15 whitespace-nowrap active:scale-[0.98]"
            >
              Today
            </button>
          )}
        </div>
      </div>

      {/* Report type tabs + range indicator */}
      <section className="bg-white dark:bg-[#111E1A] rounded-2xl border border-[#E2EAE6] dark:border-[#20342D] p-4 sm:p-5 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div
            role="tablist"
            aria-label="Report period"
            className="flex flex-wrap sm:inline-flex items-center gap-1 p-1 rounded-xl bg-[#F5F8F6] dark:bg-[#0D1A16] border border-[#E2EAE6] dark:border-[#20342D] self-start max-w-full"
          >
            {REPORT_TABS.map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-2.5 sm:px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap ${
                    isSelected
                      ? 'bg-white dark:bg-[#172A24] text-[#047857] dark:text-[#6EE7B7] shadow-xs'
                      : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#142D27] dark:hover:text-[#EAF4F0]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#142D27] dark:text-[#EAF4F0]">
            <div className="inline-flex items-center gap-2">
              <Calendar
                className="h-4 w-4 text-[#059669] dark:text-[#34D399] shrink-0"
                aria-hidden="true"
              />
              <span className="font-medium tabular-nums">
                {report ? formatDateRange(report.startDate, report.endDate) : 'Loading range…'}
              </span>
            </div>
            <span className="text-xs text-[#64748B] dark:text-[#94A3B8] hidden sm:inline">
              · Reference: {formatLongDate(selectedDate)}
            </span>
          </div>
        </div>

        <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{activeTabInfo.description}</p>
      </section>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-[#FECACA] dark:border-[#DC2626]/40 bg-[#FEF2F2] dark:bg-[#DC2626]/15 px-4 py-3 text-sm text-[#DC2626] dark:text-[#FCA5A5]"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span className="flex-1">{error}</span>
          <button
            type="button"
            onClick={() => void fetchReport()}
            className="text-xs font-semibold underline underline-offset-2"
          >
            Retry
          </button>
        </div>
      )}

      {/* Summary metrics or friendly empty state */}
      {!isLoading && report && !hasData ? (
        <section className="bg-white dark:bg-[#111E1A] rounded-2xl border border-[#E2EAE6] dark:border-[#20342D] px-6 py-14 text-center space-y-3">
          <h2 className="text-base font-semibold text-[#142D27] dark:text-[#EAF4F0]">
            No readings recorded for this period
          </h2>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] max-w-md mx-auto">
            There are no glucose readings between{' '}
            <span className="font-medium text-[#142D27] dark:text-[#EAF4F0]">
              {formatDateRange(report.startDate, report.endDate)}
            </span>
            . Choose another reference date or log a reading from the dashboard.
          </p>
          <div className="pt-1">
            <Link
              to="/"
              className="inline-flex items-center justify-center h-9 rounded-xl bg-[#059669] px-4 text-xs font-medium text-white hover:bg-[#047857]"
            >
              Go to dashboard
            </Link>
          </div>
        </section>
      ) : (
        <>
          <SummaryStatGrid
            summary={report?.summary ?? null}
            isLoading={isLoading}
            periodLabel={activeTabInfo.label}
          />

          {/* Trend / Slot Chart */}
          <section className="bg-white dark:bg-[#111E1A] rounded-2xl border border-[#E2EAE6] dark:border-[#20342D] p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-[#142D27] dark:text-[#EAF4F0]">
                  {activeTab === 'daily' ? 'Slot-by-slot readings' : 'Daily average trend'}
                </h2>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                  {activeTab === 'daily'
                    ? 'Recorded glucose values in chronological slot order (mg/dl).'
                    : 'Plotted exclusively from days with recorded readings—missing days are never fabricated.'}
                </p>
              </div>
              {report && (
                <span className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                  {formatDateRange(report.startDate, report.endDate)}
                </span>
              )}
            </div>

            {isLoading ? (
              <div className="h-[250px] rounded-xl bg-[#F5F8F6] dark:bg-[#162621] animate-pulse" />
            ) : activeTab === 'daily' ? (
              <DailySlotChart readings={report?.readings ?? []} />
            ) : (
              <GlucoseTrendChart data={report?.dailyTrend ?? []} />
            )}
          </section>

          {/* Chronological slot-by-slot breakdown */}
          <section className="bg-white dark:bg-[#111E1A] rounded-2xl border border-[#E2EAE6] dark:border-[#20342D] overflow-hidden">
            <div className="px-5 sm:px-6 py-4 border-b border-[#EDF2EF] dark:border-[#1B2D27] flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#142D27] dark:text-[#EAF4F0]">
                {activeTab === 'daily' ? 'Daily breakdown' : 'Recorded readings in period'}
              </h2>
              <span className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                {report?.summary.count ?? 0}{' '}
                {report?.summary.count === 1 ? 'reading' : 'readings'}
              </span>
            </div>

            {isLoading ? (
              <div className="p-5 space-y-3 animate-pulse">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="h-10 rounded-lg bg-[#F5F8F6] dark:bg-[#162621]"
                  />
                ))}
              </div>
            ) : (
              <div className="divide-y divide-[#EDF2EF] dark:divide-[#1B2D27]">
                {groupedByDate.map(([dateStr, dayReadings]) => (
                  <div key={dateStr} className="px-5 sm:px-6 py-4 space-y-2.5">
                    <p className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                      {formatMediumDate(dateStr)}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                      {dayReadings.map((reading) => (
                        <div
                          key={reading.id}
                          className="rounded-xl bg-[#F8FAF9] dark:bg-[#14221D] border border-[#E8EFEA] dark:border-[#21362E] px-3.5 py-2.5 flex items-center justify-between gap-2"
                        >
                          <span className="text-xs font-medium text-[#475569] dark:text-[#CBD5E1] truncate">
                            {SLOT_LABELS[reading.slot]}
                          </span>
                          <span className="text-sm font-semibold text-[#142D27] dark:text-[#EAF4F0] tabular-nums whitespace-nowrap">
                            {reading.value}{' '}
                            <span className="text-[11px] font-normal text-[#64748B] dark:text-[#94A3B8]">
                              mg/dl
                            </span>
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
