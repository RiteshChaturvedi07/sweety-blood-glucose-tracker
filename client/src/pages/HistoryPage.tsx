import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { DeleteConfirmDialog } from '../components/DeleteConfirmDialog';
import { ReadingFormModal } from '../components/ReadingFormModal';
import { Toast, type ToastMessage } from '../components/Toast';
import { ApiClientError, readingsApi } from '../services/api';
import type { PaginationMeta, Reading, ReadingSlot } from '../types/index';
import { formatMediumDate, getTodayDateString } from '../utils/date';
import { READING_SLOTS, SLOT_LABELS } from '../utils/slots';

const DEFAULT_PAGE_LIMIT = 20;

export function HistoryPage() {
  const todayStr = getTodayDateString();
  const [dateFilter, setDateFilter] = useState('');
  const [slotFilter, setSlotFilter] = useState<ReadingSlot | ''>('');
  const [page, setPage] = useState(1);

  const [readings, setReadings] = useState<Reading[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: DEFAULT_PAGE_LIMIT,
    total: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    mode: 'create' | 'edit';
    editingReading?: Reading | null;
  }>({
    isOpen: false,
    mode: 'create',
  });
  const [deletingReading, setDeletingReading] = useState<Reading | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const fetchReadings = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await readingsApi.list({
        date: dateFilter || undefined,
        slot: slotFilter || undefined,
        page,
        limit: DEFAULT_PAGE_LIMIT,
      });
      setReadings(response.readings);
      setPagination(response.pagination);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to load your reading history right now.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [dateFilter, slotFilter, page]);

  useEffect(() => {
    void fetchReadings();
  }, [fetchReadings]);

  function showToast(type: 'success' | 'error', text: string) {
    setToast({ id: Date.now(), type, text });
  }

  function handleClearFilters() {
    setDateFilter('');
    setSlotFilter('');
    setPage(1);
  }

  async function handleModalSuccess(_reading: Reading, mode: 'create' | 'edit') {
    setModalState((prev) => ({ ...prev, isOpen: false }));
    showToast(
      'success',
      mode === 'edit' ? 'Glucose reading updated.' : 'Glucose reading recorded.',
    );
    await fetchReadings();
  }

  async function handleConfirmDelete() {
    if (!deletingReading || isDeleting) return;
    setIsDeleting(true);
    try {
      await readingsApi.remove(deletingReading.id);
      setDeletingReading(null);
      showToast('success', 'Glucose reading deleted.');
      if (readings.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        await fetchReadings();
      }
    } catch (err) {
      showToast(
        'error',
        err instanceof ApiClientError ? err.message : 'Unable to delete reading right now.',
      );
    } finally {
      setIsDeleting(false);
    }
  }

  const hasFilters = Boolean(dateFilter || slotFilter);
  const startItem = pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const endItem = Math.min(pagination.total, pagination.page * pagination.limit);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-[#142D27] dark:text-[#EAF4F0]">
            Reading history
          </h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-1">
            Browse, filter, edit, and manage all your recorded glucose readings.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalState({ isOpen: true, mode: 'create', editingReading: null })}
          className="h-10 inline-flex items-center justify-center gap-2 rounded-xl bg-[#059669] px-4 text-sm font-medium text-white hover:bg-[#047857] whitespace-nowrap shrink-0 self-start sm:self-auto active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add reading</span>
        </button>
      </div>

      {/* Filters */}
      <section
        aria-label="Filter readings"
        className="bg-white dark:bg-[#111E1A] rounded-2xl border border-[#E2EAE6] dark:border-[#20342D] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-end gap-4"
      >
        <div className="space-y-1.5 sm:w-48">
          <label
            htmlFor="history-date-filter"
            className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8]"
          >
            Filter by date
          </label>
          <input
            id="history-date-filter"
            type="date"
            max={todayStr}
            value={dateFilter}
            onChange={(e) => {
              setDateFilter(e.target.value);
              setPage(1);
            }}
            className="w-full h-10 rounded-xl border border-[#D6E2DC] dark:border-[#2B453C] bg-white dark:bg-[#0E1A16] px-3 text-sm text-[#142D27] dark:text-[#EAF4F0] tabular-nums focus:border-[#059669] focus:outline-none"
          />
        </div>

        <div className="space-y-1.5 sm:w-56">
          <label
            htmlFor="history-slot-filter"
            className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8]"
          >
            Filter by time slot
          </label>
          <select
            id="history-slot-filter"
            value={slotFilter}
            onChange={(e) => {
              setSlotFilter(e.target.value as ReadingSlot | '');
              setPage(1);
            }}
            className="w-full h-10 rounded-xl border border-[#D6E2DC] dark:border-[#2B453C] bg-white dark:bg-[#0E1A16] px-3 text-sm text-[#142D27] dark:text-[#EAF4F0] focus:border-[#059669] focus:outline-none"
          >
            <option value="">All time slots</option>
            {READING_SLOTS.map((slot) => (
              <option key={slot} value={slot}>
                {SLOT_LABELS[slot]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 sm:ml-auto">
          {hasFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="inline-flex items-center gap-1.5 h-10 rounded-xl border border-[#D6E2DC] dark:border-[#2B453C] px-3.5 text-sm font-medium text-[#475569] dark:text-[#CBD5E1] hover:text-[#142D27] dark:hover:text-[#EAF4F0] hover:bg-[#F5F8F6] dark:hover:bg-[#172722] whitespace-nowrap active:scale-[0.98]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear filters</span>
            </button>
          )}
          <span className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums whitespace-nowrap">
            {pagination.total} {pagination.total === 1 ? 'reading' : 'readings'}
          </span>
        </div>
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
            onClick={() => void fetchReadings()}
            className="text-xs font-semibold underline underline-offset-2"
          >
            Retry
          </button>
        </div>
      )}

      {/* Content table / mobile cards */}
      <section className="bg-white dark:bg-[#111E1A] rounded-2xl border border-[#E2EAE6] dark:border-[#20342D] overflow-hidden">
        {isLoading ? (
          <div className="p-5 space-y-2.5 animate-pulse" aria-busy="true">
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <div
                key={idx}
                className="h-11 rounded-xl bg-[#F5F8F6] dark:bg-[#162621]"
              />
            ))}
          </div>
        ) : readings.length === 0 ? (
          <div className="px-6 py-14 text-center space-y-2.5">
            <p className="text-base font-semibold text-[#142D27] dark:text-[#EAF4F0]">
              {hasFilters ? 'No readings match your filters' : 'No readings recorded yet'}
            </p>
            <p className="text-sm text-[#64748B] dark:text-[#94A3B8] max-w-sm mx-auto">
              {hasFilters
                ? 'Try choosing a different date or clearing your active filters.'
                : 'Add your first blood glucose reading to start building your history.'}
            </p>
            <div className="pt-2">
              {hasFilters ? (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#D6E2DC] dark:border-[#2B453C] px-4 py-2 text-sm font-medium text-[#142D27] dark:text-[#EAF4F0] hover:bg-[#F5F8F6] dark:hover:bg-[#172722]"
                >
                  Clear filters
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    setModalState({ isOpen: true, mode: 'create', editingReading: null })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#059669] px-4 py-2 text-sm font-medium text-white hover:bg-[#047857]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Add reading</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#EDF2EF] dark:border-[#1B2D27] bg-[#FAFDFB] dark:bg-[#0F1B17] text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                    <th scope="col" className="py-3 pl-6 pr-4">
                      Date
                    </th>
                    <th scope="col" className="py-3 px-4">
                      Time slot
                    </th>
                    <th scope="col" className="py-3 px-4 text-right">
                      Glucose
                    </th>
                    <th scope="col" className="py-3 pl-4 pr-6 text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF2EF] dark:divide-[#1B2D27] text-sm">
                  {readings.map((reading) => (
                    <tr
                      key={reading.id}
                      className="hover:bg-[#F9FCFA] dark:hover:bg-[#14221D] transition-colors"
                    >
                      <td className="py-3 pl-6 pr-4 font-medium text-[#142D27] dark:text-[#EAF4F0] tabular-nums whitespace-nowrap">
                        {formatMediumDate(reading.date)}
                      </td>
                      <td className="py-3 px-4 text-[#475569] dark:text-[#CBD5E1]">
                        {SLOT_LABELS[reading.slot]}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums whitespace-nowrap">
                        <span className="font-semibold text-[#142D27] dark:text-[#EAF4F0]">
                          {reading.value}
                        </span>{' '}
                        <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">mg/dl</span>
                      </td>
                      <td className="py-3 pl-4 pr-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              setModalState({
                                isOpen: true,
                                mode: 'edit',
                                editingReading: reading,
                              })
                            }
                            aria-label={`Edit ${SLOT_LABELS[reading.slot]} reading on ${reading.date}`}
                            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#142D27] dark:text-[#EAF4F0] hover:bg-[#EDF2EF] dark:hover:bg-[#1D312B]"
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
                            aria-label={`Delete ${SLOT_LABELS[reading.slot]} reading on ${reading.date}`}
                            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#64748B] dark:text-[#94A3B8] hover:bg-[#FEF2F2] dark:hover:bg-[#DC2626]/15 hover:text-[#DC2626] dark:hover:text-[#FCA5A5]"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile stacked cards */}
            <ul className="md:hidden divide-y divide-[#EDF2EF] dark:divide-[#1B2D27]">
              {readings.map((reading) => (
                <li key={reading.id} className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm font-semibold text-[#142D27] dark:text-[#EAF4F0]">
                      {SLOT_LABELS[reading.slot]}
                    </p>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                      {formatMediumDate(reading.date)}
                    </p>
                    <p className="text-base font-semibold text-[#047857] dark:text-[#34D399] tabular-nums pt-1">
                      {reading.value}{' '}
                      <span className="text-xs font-normal text-[#64748B] dark:text-[#94A3B8]">
                        mg/dl
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setModalState({
                          isOpen: true,
                          mode: 'edit',
                          editingReading: reading,
                        })
                      }
                      aria-label={`Edit ${SLOT_LABELS[reading.slot]} reading on ${reading.date}`}
                      className="h-11 w-11 inline-flex items-center justify-center rounded-xl border border-[#E2EAE6] dark:border-[#2B453C] text-[#142D27] dark:text-[#EAF4F0] hover:bg-[#F5F8F6] dark:hover:bg-[#172722] active:scale-[0.97]"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingReading(reading)}
                      aria-label={`Delete ${SLOT_LABELS[reading.slot]} reading on ${reading.date}`}
                      className="h-11 w-11 inline-flex items-center justify-center rounded-xl border border-[#E2EAE6] dark:border-[#2B453C] text-[#64748B] dark:text-[#94A3B8] hover:border-[#FECACA] dark:hover:border-[#DC2626]/40 hover:bg-[#FEF2F2] dark:hover:bg-[#DC2626]/15 hover:text-[#DC2626] dark:hover:text-[#FCA5A5] active:scale-[0.97]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            {/* Pagination bar */}
            {pagination.totalPages > 1 && (
              <div className="border-t border-[#EDF2EF] dark:border-[#1B2D27] px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                  Showing {startItem}–{endItem} of {pagination.total} · Page {pagination.page} of{' '}
                  {pagination.totalPages}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!pagination.hasPrevPage}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="h-9 inline-flex items-center gap-1 rounded-xl border border-[#D6E2DC] dark:border-[#2B453C] px-3 text-xs font-medium text-[#142D27] dark:text-[#EAF4F0] hover:bg-[#F5F8F6] dark:hover:bg-[#172722] disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.98]"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Previous</span>
                  </button>
                  <button
                    type="button"
                    disabled={!pagination.hasNextPage}
                    onClick={() => setPage((p) => p + 1)}
                    className="h-9 inline-flex items-center gap-1 rounded-xl border border-[#D6E2DC] dark:border-[#2B453C] px-3 text-xs font-medium text-[#142D27] dark:text-[#EAF4F0] hover:bg-[#F5F8F6] dark:hover:bg-[#172722] disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.98]"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      <ReadingFormModal
        isOpen={modalState.isOpen}
        mode={modalState.mode}
        initialDate={dateFilter || todayStr}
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
