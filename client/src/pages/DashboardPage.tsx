import {
  AlertCircle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Moon,
  Pencil,
  Plus,
  Sun,
  Sunrise,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { DeleteConfirmDialog } from '../components/DeleteConfirmDialog';
import { GlucoseTrendChart } from '../components/GlucoseTrendChart';
import { ReadingFormModal } from '../components/ReadingFormModal';
import { SummaryStatGrid } from '../components/SummaryStatGrid';
import { Toast, type ToastMessage } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import { useDashboardData } from '../hooks/useDashboardData';
import { ApiClientError, readingsApi } from '../services/api';
import type { Reading, ReadingSlot } from '../types/index';
import {
  formatDateRange,
  formatLongDate,
  formatMediumDate,
  getGreetingPrefix,
  getTodayDateString,
  isFutureDateString,
  shiftDateString,
} from '../utils/date';
import {
  MAX_READINGS_PER_DAY,
  READING_SLOTS,
  SLOT_DESCRIPTIONS,
  SLOT_LABELS,
} from '../utils/slots';

const SLOT_ICONS: Record<ReadingSlot, typeof Sunrise> = {
  MORNING_FASTING: Sunrise,
  AFTER_BREAKFAST: Coffee,
  AFTER_LUNCH: Sun,
  AFTER_DINNER: Moon,
};

export function DashboardPage() {
  const { user } = useAuth();
  const todayStr = getTodayDateString();
  const [selectedDate, setSelectedDate] = useState(todayStr);

  const { dailyReport, mtdReport, recentReadings, isLoading, error, refresh } =
    useDashboardData(selectedDate);

  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    mode: 'create' | 'edit';
    initialSlot?: ReadingSlot;
    editingReading?: Reading | null;
  }>({
    isOpen: false,
    mode: 'create',
  });

  const [deletingReading, setDeletingReading] = useState<Reading | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const firstName = (user?.name || '').trim().split(/\s+/)[0] || 'there';
  const isToday = selectedDate === todayStr;

  const readingsBySlot = useMemo(() => {
    const map = new Map<ReadingSlot, Reading>();
    for (const reading of dailyReport?.readings ?? []) {
      map.set(reading.slot, reading);
    }
    return map;
  }, [dailyReport]);

  const recordedCount = readingsBySlot.size;
  const progressPercent = Math.min(100, (recordedCount / MAX_READINGS_PER_DAY) * 100);

  function showToast(type: 'success' | 'error', text: string) {
    setToast({ id: Date.now(), type, text });
  }

  function handlePreviousDay() {
    setSelectedDate((current) => shiftDateString(current, -1));
  }

  function handleNextDay() {
    setSelectedDate((current) => {
      const next = shiftDateString(current, 1);
      return next > todayStr ? current : next;
    });
  }

  function handleDateInputChange(nextValue: string) {
    if (!nextValue || isFutureDateString(nextValue)) {
      return;
    }
    setSelectedDate(nextValue);
  }

  function openCreateModal(slot?: ReadingSlot) {
    const firstEmptySlot =
      slot ?? READING_SLOTS.find((s) => !readingsBySlot.has(s)) ?? 'MORNING_FASTING';
    setModalState({
      isOpen: true,
      mode: 'create',
      initialSlot: firstEmptySlot,
      editingReading: null,
    });
  }

  function openEditModal(reading: Reading) {
    setModalState({
      isOpen: true,
      mode: 'edit',
      editingReading: reading,
    });
  }

  async function handleModalSuccess(_reading: Reading, mode: 'create' | 'edit') {
    setModalState((prev) => ({ ...prev, isOpen: false }));
    showToast(
      'success',
      mode === 'edit' ? 'Glucose reading updated.' : 'Glucose reading recorded.',
    );
    await refresh();
  }

  async function handleConfirmDelete() {
    if (!deletingReading || isDeleting) return;
    setIsDeleting(true);
    try {
      await readingsApi.remove(deletingReading.id);
      setDeletingReading(null);
      showToast('success', 'Glucose reading deleted.');
      await refresh();
    } catch (err) {
      const message =
        err instanceof ApiClientError ? err.message : 'Unable to delete reading right now.';
      showToast('error', message);
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Greeting & primary CTA */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#059669] dark:text-[#34D399]">
            A little care, every day.
          </p>
          <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-[#142D27] dark:text-[#EAF4F0] mt-0.5">
            {getGreetingPrefix()}, {firstName}
          </h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span>{isToday ? 'Today’s overview' : 'Selected date overview'}</span>
            <span aria-hidden="true">·</span>
            <span>{formatLongDate(selectedDate)}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => openCreateModal()}
          className="h-10 inline-flex items-center justify-center gap-2 rounded-xl bg-[#059669] px-4 text-sm font-medium text-white hover:bg-[#047857] shadow-xs whitespace-nowrap shrink-0 self-start sm:self-auto active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add reading</span>
        </button>
      </div>

      {/* Selected date bar + daily progress */}
      <section
        aria-label="Selected date and daily progress"
        className="bg-white dark:bg-[#111E1A] rounded-2xl border border-[#E2EAE6] dark:border-[#20342D] px-4 py-3.5 sm:px-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
      >
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handlePreviousDay}
            aria-label="Previous day"
            className="h-9 w-9 inline-flex items-center justify-center rounded-xl border border-[#D6E2DC] dark:border-[#2B453C] bg-white dark:bg-[#162621] text-[#142D27] dark:text-[#EAF4F0] hover:bg-[#F5F8F6] dark:hover:bg-[#1D312B] active:scale-[0.97]"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <label htmlFor="dashboard-date" className="sr-only">
            Select date
          </label>
          <input
            id="dashboard-date"
            type="date"
            value={selectedDate}
            max={todayStr}
            onChange={(e) => handleDateInputChange(e.target.value)}
            className="h-9 rounded-xl border border-[#D6E2DC] dark:border-[#2B453C] bg-white dark:bg-[#0E1A16] px-3 text-sm font-medium text-[#142D27] dark:text-[#EAF4F0] tabular-nums focus:border-[#059669] focus:outline-none"
          />

          <button
            type="button"
            onClick={handleNextDay}
            disabled={isToday}
            aria-label="Next day"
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
              Back to today
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 md:min-w-[260px]">
          <div className="flex-1 space-y-1.5">
            <div className="flex items-center justify-between text-xs gap-3">
              <span className="font-medium text-[#142D27] dark:text-[#EAF4F0]">
                Daily completion
              </span>
              <span className="font-semibold text-[#047857] dark:text-[#34D399] tabular-nums">
                {recordedCount} / {MAX_READINGS_PER_DAY} recorded
              </span>
            </div>
            <div
              className="h-2 w-full rounded-full bg-[#E8EFEA] dark:bg-[#1B2D27] overflow-hidden"
              role="progressbar"
              aria-valuenow={recordedCount}
              aria-valuemin={0}
              aria-valuemax={MAX_READINGS_PER_DAY}
              aria-label="Daily readings recorded"
            >
              <div
                className="h-full rounded-full bg-[#059669] dark:bg-[#10B981] transition-[width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-[#FECACA] dark:border-[#DC2626]/40 bg-[#FEF2F2] dark:bg-[#DC2626]/15 px-4 py-3 text-sm text-[#DC2626] dark:text-[#FCA5A5]"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex-1">
            <p>{error}</p>
          </div>
          <button
            type="button"
            onClick={() => void refresh()}
            className="text-xs font-semibold underline underline-offset-2 whitespace-nowrap"
          >
            Retry
          </button>
        </div>
      )}

      {/* Four daily reading slot cards */}
      <section aria-label="Daily reading slots" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#142D27] dark:text-[#EAF4F0]">
            Daily readings
          </h2>
          <span className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
            {formatMediumDate(selectedDate)}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {READING_SLOTS.map((slot) => {
            const Icon = SLOT_ICONS[slot];
            const reading = readingsBySlot.get(slot);
            const label = SLOT_LABELS[slot];

            if (isLoading) {
              return (
                <div
                  key={slot}
                  className="bg-white dark:bg-[#111E1A] rounded-2xl border border-[#E2EAE6] dark:border-[#20342D] p-4 space-y-3.5 animate-pulse"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-xl bg-[#EDF2EF] dark:bg-[#1B2D27]" />
                    <div className="space-y-1.5 flex-1">
                      <div className="h-3.5 w-24 rounded bg-[#EDF2EF] dark:bg-[#1B2D27]" />
                      <div className="h-3 w-32 rounded bg-[#EDF2EF] dark:bg-[#1B2D27]" />
                    </div>
                  </div>
                  <div className="h-8 w-24 rounded bg-[#EDF2EF] dark:bg-[#1B2D27]" />
                  <div className="h-7 w-full rounded bg-[#EDF2EF] dark:bg-[#1B2D27]" />
                </div>
              );
            }

            return (
              <article
                key={slot}
                className={`rounded-2xl p-4 flex flex-col justify-between gap-3.5 transition-colors ${
                  reading
                    ? 'bg-white dark:bg-[#111E1A] border border-[#CFE3D9] dark:border-[#27443A] hover:border-[#059669]/50 dark:hover:border-[#34D399]/40'
                    : 'bg-[#FAFDFB] dark:bg-[#0E1A16] border border-dashed border-[#D3E0D9] dark:border-[#233831] hover:border-[#9EC6B3] dark:hover:border-[#345449]'
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                        reading
                          ? 'bg-[#D1FAE5] dark:bg-[#059669]/20 text-[#047857] dark:text-[#6EE7B7]'
                          : 'bg-[#EDF2EF] dark:bg-[#172722] text-[#64748B] dark:text-[#94A3B8]'
                      }`}
                    >
                      <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-[#142D27] dark:text-[#EAF4F0] truncate">
                        {label}
                      </h3>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
                        {SLOT_DESCRIPTIONS[slot]}
                      </p>
                    </div>
                  </div>
                </div>

                {reading ? (
                  <div className="space-y-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-[28px] font-semibold tracking-tight text-[#142D27] dark:text-[#EAF4F0] tabular-nums leading-none">
                          {reading.value}
                        </span>
                        <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                          mg/dl
                        </span>
                      </div>
                      <span className="text-[11px] font-medium text-[#047857] dark:text-[#34D399]">
                        Recorded
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 pt-2.5 border-t border-[#EDF2EF] dark:border-[#1B2D27]">
                      <button
                        type="button"
                        onClick={() => openEditModal(reading)}
                        aria-label={`Edit ${label} reading`}
                        className="h-8 inline-flex items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[#142D27] dark:text-[#EAF4F0] hover:bg-[#F5F8F6] dark:hover:bg-[#172722] whitespace-nowrap active:scale-[0.97]"
                      >
                        <Pencil
                          className="h-3.5 w-3.5 text-[#64748B] dark:text-[#94A3B8]"
                          aria-hidden="true"
                        />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingReading(reading)}
                        aria-label={`Delete ${label} reading`}
                        className="h-8 inline-flex items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[#64748B] dark:text-[#94A3B8] hover:bg-[#FEF2F2] dark:hover:bg-[#DC2626]/15 hover:text-[#DC2626] dark:hover:text-[#FCA5A5] whitespace-nowrap active:scale-[0.97]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-baseline justify-between gap-2 min-h-[28px]">
                      <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">Not recorded yet</p>
                    </div>
                    <div className="pt-2.5 border-t border-[#E6EEEA] dark:border-[#1B2D27]">
                      <button
                        type="button"
                        onClick={() => openCreateModal(slot)}
                        aria-label={`Add ${label} reading`}
                        className="h-8 inline-flex items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-[#047857] dark:text-[#6EE7B7] bg-[#D1FAE5]/70 dark:bg-[#059669]/20 hover:bg-[#D1FAE5] dark:hover:bg-[#059669]/30 whitespace-nowrap active:scale-[0.97]"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Add reading</span>
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* Daily statistics summary */}
      <section aria-label="Selected day summary" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#142D27] dark:text-[#EAF4F0]">
            Daily statistics
          </h2>
          {!isLoading && dailyReport && dailyReport.summary.count === 0 && (
            <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              No readings logged for this date
            </span>
          )}
        </div>
        <SummaryStatGrid
          summary={dailyReport?.summary ?? null}
          isLoading={isLoading}
          periodLabel="Daily"
        />
      </section>

      {/* Trend chart & recent history */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <section
          aria-label="Month-to-date glucose trend"
          className="lg:col-span-7 min-w-0 bg-white dark:bg-[#111E1A] rounded-2xl border border-[#E2EAE6] dark:border-[#20342D] p-5 space-y-4 flex flex-col justify-between"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#142D27] dark:text-[#EAF4F0]">
                Month-to-date trend
              </h2>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                {mtdReport
                  ? `Daily averages · ${formatDateRange(mtdReport.startDate, mtdReport.endDate)}`
                  : 'Recorded daily averages for the current month'}
              </p>
            </div>
            <Link
              to="/reports"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#059669] dark:text-[#34D399] hover:text-[#047857] dark:hover:text-[#6EE7B7] whitespace-nowrap"
            >
              <span>Full reports</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {isLoading ? (
            <div className="h-[245px] rounded-xl bg-[#F5F8F6] dark:bg-[#162621] animate-pulse" />
          ) : (
            <GlucoseTrendChart
              data={mtdReport?.dailyTrend ?? []}
              height={245}
              emptyTitle="No monthly trend data yet"
              emptyDescription="Record glucose readings during this month to plot your real daily averages."
            />
          )}
        </section>

        <section
          aria-label="Recent reading history"
          className="lg:col-span-5 min-w-0 bg-white dark:bg-[#111E1A] rounded-2xl border border-[#E2EAE6] dark:border-[#20342D] p-5 space-y-4 flex flex-col"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#142D27] dark:text-[#EAF4F0]">
                Recent readings
              </h2>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                Latest recorded entries
              </p>
            </div>
            <Link
              to="/history"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#059669] dark:text-[#34D399] hover:text-[#047857] dark:hover:text-[#6EE7B7] whitespace-nowrap"
            >
              <span>View all</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {isLoading ? (
            <div className="space-y-3 animate-pulse">
              {[0, 1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className="h-11 rounded-xl bg-[#F5F8F6] dark:bg-[#162621]"
                />
              ))}
            </div>
          ) : recentReadings.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center rounded-xl bg-[#F8FAF9] dark:bg-[#14221D] border border-dashed border-[#D6E2DC] dark:border-[#243B33] px-5 py-8 text-center space-y-2">
              <p className="text-sm font-semibold text-[#142D27] dark:text-[#EAF4F0]">
                No readings recorded yet
              </p>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] max-w-xs">
                Add your first glucose reading to start building your personal history.
              </p>
              <button
                type="button"
                onClick={() => openCreateModal()}
                className="mt-2 h-9 inline-flex items-center gap-1.5 rounded-xl bg-[#059669] px-3.5 text-xs font-medium text-white hover:bg-[#047857] active:scale-[0.98]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add first reading</span>
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#EDF2EF] dark:divide-[#1B2D27]">
              {recentReadings.slice(0, 5).map((reading) => (
                <li
                  key={reading.id}
                  className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#142D27] dark:text-[#EAF4F0] truncate">
                      {SLOT_LABELS[reading.slot]}
                    </p>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                      {formatMediumDate(reading.date)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm font-semibold text-[#142D27] dark:text-[#EAF4F0] tabular-nums">
                      {reading.value}{' '}
                      <span className="text-xs font-normal text-[#64748B] dark:text-[#94A3B8]">
                        mg/dl
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => openEditModal(reading)}
                      aria-label={`Edit ${SLOT_LABELS[reading.slot]} reading on ${reading.date}`}
                      className="p-1.5 rounded-lg text-[#64748B] dark:text-[#94A3B8] hover:text-[#142D27] dark:hover:text-[#EAF4F0] hover:bg-[#F5F8F6] dark:hover:bg-[#172722]"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <ReadingFormModal
        isOpen={modalState.isOpen}
        mode={modalState.mode}
        initialDate={selectedDate}
        initialSlot={modalState.initialSlot}
        editingReading={modalState.editingReading}
        onClose={() => setModalState((prev) => ({ ...prev, isOpen: false }))}
        onSuccess={(reading, mode) => void handleModalSuccess(reading, mode)}
      />

      <DeleteConfirmDialog
        reading={deletingReading}
        isDeleting={isDeleting}
        onCancel={() => setDeletingReading(null)}
        onConfirm={() => void handleConfirmDelete()}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
