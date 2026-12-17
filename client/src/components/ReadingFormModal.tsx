import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Droplets, Loader2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { ApiClientError, readingsApi } from '../services/api';
import type { Reading, ReadingSlot } from '../types/index';
import { getTodayDateString, isFutureDateString } from '../utils/date';
import {
  MAX_GLUCOSE_VALUE,
  MIN_GLUCOSE_VALUE,
  READING_SLOTS,
  SLOT_LABELS,
} from '../utils/slots';

const readingFormSchema = z.object({
  date: z
    .string()
    .trim()
    .min(1, 'Please select a date.')
    .refine((val) => /^\d{4}-\d{2}-\d{2}$/.test(val), 'Please enter a valid date.')
    .refine((val) => !isFutureDateString(val), 'Date cannot be in the future.'),
  slot: z.enum(READING_SLOTS, { error: 'Please select a reading time slot.' }),
  value: z
    .string()
    .trim()
    .superRefine((val, ctx) => {
      if (val === '') {
        ctx.addIssue({
          code: 'custom',
          message: 'Please enter a glucose value.',
        });
        return;
      }
      const parsed = Number(val);
      if (
        !Number.isFinite(parsed) ||
        !Number.isInteger(parsed) ||
        parsed < MIN_GLUCOSE_VALUE ||
        parsed > MAX_GLUCOSE_VALUE
      ) {
        ctx.addIssue({
          code: 'custom',
          message: 'Value must be between 40 and 600 mg/dl.',
        });
      }
    }),
});

type ReadingFormValues = z.infer<typeof readingFormSchema>;

export interface ReadingFormModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  initialDate?: string;
  initialSlot?: ReadingSlot;
  editingReading?: Reading | null;
  onClose: () => void;
  onSuccess: (reading: Reading, mode: 'create' | 'edit') => void;
  submitReading?: (
    mode: 'create' | 'edit',
    payload: { id?: string; date: string; slot: ReadingSlot; value: number },
  ) => Promise<Reading>;
}

export function ReadingFormModal({
  isOpen,
  mode,
  initialDate,
  initialSlot,
  editingReading,
  onClose,
  onSuccess,
  submitReading,
}: ReadingFormModalProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const submittingRef = useRef(false);
  const previousActiveRef = useRef<HTMLElement | null>(null);
  const valueInputRef = useRef<HTMLInputElement | null>(null);
  const todayStr = getTodayDateString();

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ReadingFormValues>({
    resolver: zodResolver(readingFormSchema),
    defaultValues: {
      date: editingReading?.date ?? initialDate ?? todayStr,
      slot: editingReading?.slot ?? initialSlot ?? 'MORNING_FASTING',
      value: editingReading ? String(editingReading.value) : '',
    },
  });

  const valueRegistration = register('value');

  useEffect(() => {
    if (!isOpen) return;
    previousActiveRef.current = document.activeElement as HTMLElement | null;
    setServerError(null);
    reset({
      date: editingReading?.date ?? initialDate ?? todayStr,
      slot: editingReading?.slot ?? initialSlot ?? 'MORNING_FASTING',
      value: editingReading ? String(editingReading.value) : '',
    });

    const raf = window.requestAnimationFrame(() => {
      valueInputRef.current?.focus();
    });

    return () => {
      window.cancelAnimationFrame(raf);
      previousActiveRef.current?.focus?.();
    };
  }, [isOpen, editingReading, initialDate, initialSlot, todayStr, reset]);

  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !submittingRef.current) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  async function onSubmit(formData: ReadingFormValues) {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setServerError(null);

    const numericValue = Number(formData.value.trim());

    try {
      let savedReading: Reading;

      if (submitReading) {
        savedReading = await submitReading(mode, {
          id: editingReading?.id,
          date: formData.date,
          slot: formData.slot,
          value: numericValue,
        });
      } else if (mode === 'edit' && editingReading) {
        const res = await readingsApi.update(editingReading.id, {
          date: formData.date,
          slot: formData.slot,
          value: numericValue,
        });
        savedReading = res.reading;
      } else {
        const res = await readingsApi.create({
          date: formData.date,
          slot: formData.slot,
          value: numericValue,
        });
        savedReading = res.reading;
      }

      onSuccess(savedReading, mode);
    } catch (error) {
      if (error instanceof ApiClientError) {
        setServerError(error.message);
        if (error.details) {
          if (error.details.date) {
            setError('date', { type: 'server', message: error.details.date });
          }
          if (error.details.slot) {
            setError('slot', { type: 'server', message: error.details.slot });
          }
          if (error.details.value) {
            setError('value', { type: 'server', message: error.details.value });
          }
        }
      } else if (error instanceof Error) {
        setServerError(error.message);
      } else {
        setServerError('Unable to save reading. Please try again.');
      }
    } finally {
      submittingRef.current = false;
    }
  }

  return (
    <div
      className="sweety-backdrop-in fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#142D27]/45 dark:bg-black/65 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reading-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) {
          onClose();
        }
      }}
    >
      <div className="sweety-modal-in w-full sm:max-w-md bg-white dark:bg-[#111E1A] rounded-t-2xl sm:rounded-2xl border border-[#E2EAE6] dark:border-[#233831] shadow-xl overflow-hidden max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3 px-6 py-4 border-b border-[#EDF2EF] dark:border-[#1B2D27]">
          <div className="flex items-start gap-3">
            <div className="h-9 w-9 rounded-xl bg-[#D1FAE5]/70 dark:bg-[#059669]/20 text-[#047857] dark:text-[#6EE7B7] flex items-center justify-center shrink-0 mt-0.5">
              <Droplets className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="reading-modal-title"
                className="text-lg font-semibold text-[#142D27] dark:text-[#EAF4F0] leading-snug"
              >
                {mode === 'edit' ? 'Edit glucose reading' : 'Add glucose reading'}
              </h2>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                Enter a whole number between {MIN_GLUCOSE_VALUE} and {MAX_GLUCOSE_VALUE} mg/dl.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close modal"
            className="p-2 rounded-lg text-[#64748B] dark:text-[#94A3B8] hover:text-[#142D27] dark:hover:text-[#EAF4F0] hover:bg-[#F5F8F6] dark:hover:bg-[#162621] disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="p-6 space-y-4">
          {serverError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-[#FECACA] dark:border-[#DC2626]/40 bg-[#FEF2F2] dark:bg-[#DC2626]/15 px-3.5 py-3 text-sm text-[#DC2626] dark:text-[#FCA5A5]"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{serverError}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="reading-value"
              className="block text-sm font-medium text-[#142D27] dark:text-[#EAF4F0]"
            >
              Glucose value
            </label>
            <div className="relative">
              <input
                id="reading-value"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                placeholder="e.g. 112"
                {...valueRegistration}
                ref={(el) => {
                  valueRegistration.ref(el);
                  valueInputRef.current = el;
                }}
                aria-invalid={Boolean(errors.value)}
                className={`w-full h-12 rounded-xl border pl-3.5 pr-16 text-lg font-semibold text-[#142D27] dark:text-[#EAF4F0] bg-white dark:bg-[#0E1A16] tabular-nums placeholder:text-sm placeholder:font-normal placeholder:text-[#94A3B8] focus:border-[#059669] focus:outline-none ${
                  errors.value
                    ? 'border-[#DC2626] dark:border-[#F87171]'
                    : 'border-[#D6E2DC] dark:border-[#2B453C]'
                }`}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-2 right-3 flex items-center border-l border-[#E2EAE6] dark:border-[#233831] pl-3 text-xs font-medium text-[#64748B] dark:text-[#94A3B8]"
              >
                mg/dl
              </span>
            </div>
            {errors.value && (
              <p role="alert" className="text-xs text-[#DC2626] dark:text-[#FCA5A5]">
                {errors.value.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="reading-date"
                className="block text-sm font-medium text-[#142D27] dark:text-[#EAF4F0]"
              >
                Date
              </label>
              <input
                id="reading-date"
                type="date"
                max={todayStr}
                {...register('date')}
                aria-invalid={Boolean(errors.date)}
                className={`w-full h-11 rounded-xl border px-3 text-sm text-[#142D27] dark:text-[#EAF4F0] bg-white dark:bg-[#0E1A16] tabular-nums focus:border-[#059669] focus:outline-none ${
                  errors.date
                    ? 'border-[#DC2626] dark:border-[#F87171]'
                    : 'border-[#D6E2DC] dark:border-[#2B453C]'
                }`}
              />
              {errors.date && (
                <p role="alert" className="text-xs text-[#DC2626] dark:text-[#FCA5A5]">
                  {errors.date.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reading-slot"
                className="block text-sm font-medium text-[#142D27] dark:text-[#EAF4F0]"
              >
                Time slot
              </label>
              <select
                id="reading-slot"
                {...register('slot')}
                aria-invalid={Boolean(errors.slot)}
                className={`w-full h-11 rounded-xl border px-3 text-sm text-[#142D27] dark:text-[#EAF4F0] bg-white dark:bg-[#0E1A16] focus:border-[#059669] focus:outline-none ${
                  errors.slot
                    ? 'border-[#DC2626] dark:border-[#F87171]'
                    : 'border-[#D6E2DC] dark:border-[#2B453C]'
                }`}
              >
                {READING_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {SLOT_LABELS[slot]}
                  </option>
                ))}
              </select>
              {errors.slot && (
                <p role="alert" className="text-xs text-[#DC2626] dark:text-[#FCA5A5]">
                  {errors.slot.message}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#EDF2EF] dark:border-[#1B2D27]">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="h-10 rounded-xl border border-[#D6E2DC] dark:border-[#2B453C] bg-white dark:bg-[#162621] px-4 text-sm font-medium text-[#142D27] dark:text-[#EAF4F0] hover:bg-[#F5F8F6] dark:hover:bg-[#1D312B] disabled:opacity-50 whitespace-nowrap active:scale-[0.98]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-10 inline-flex items-center justify-center gap-2 rounded-xl bg-[#059669] px-5 text-sm font-medium text-white hover:bg-[#047857] disabled:opacity-60 whitespace-nowrap active:scale-[0.98]"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>
                {isSubmitting
                  ? 'Saving…'
                  : mode === 'edit'
                    ? 'Save changes'
                    : 'Save reading'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
