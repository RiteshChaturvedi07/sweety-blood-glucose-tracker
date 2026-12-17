import { Loader2, Trash2 } from 'lucide-react';
import { useEffect } from 'react';
import type { Reading } from '../types/index';
import { formatMediumDate } from '../utils/date';
import { getSlotLabel } from '../utils/slots';

interface DeleteConfirmDialogProps {
  reading: Reading | null;
  isDeleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteConfirmDialog({
  reading,
  isDeleting,
  onCancel,
  onConfirm,
}: DeleteConfirmDialogProps) {
  useEffect(() => {
    if (!reading) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !isDeleting) {
        onCancel();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [reading, isDeleting, onCancel]);

  if (!reading) return null;

  return (
    <div
      className="sweety-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#142D27]/45 dark:bg-black/65 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-reading-title"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isDeleting) {
          onCancel();
        }
      }}
    >
      <div className="sweety-modal-in w-full max-w-sm bg-white dark:bg-[#111E1A] rounded-2xl border border-[#E2EAE6] dark:border-[#233831] shadow-xl p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-[#FEF2F2] dark:bg-[#DC2626]/15 text-[#DC2626] dark:text-[#FCA5A5] flex items-center justify-center shrink-0">
            <Trash2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="delete-reading-title"
              className="text-base font-semibold text-[#142D27] dark:text-[#EAF4F0]"
            >
              Delete reading?
            </h2>
            <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-1 leading-relaxed">
              This will permanently remove your{' '}
              <span className="font-medium text-[#142D27] dark:text-[#EAF4F0]">
                {getSlotLabel(reading.slot)}
              </span>{' '}
              reading of{' '}
              <span className="font-medium text-[#142D27] dark:text-[#EAF4F0] tabular-nums">
                {reading.value} mg/dl
              </span>{' '}
              on {formatMediumDate(reading.date)}.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className="h-9.5 rounded-xl border border-[#D6E2DC] dark:border-[#2B453C] bg-white dark:bg-[#162621] px-4 text-sm font-medium text-[#142D27] dark:text-[#EAF4F0] hover:bg-[#F5F8F6] dark:hover:bg-[#1D312B] disabled:opacity-50 active:scale-[0.98]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="h-9.5 inline-flex items-center gap-2 rounded-xl bg-[#DC2626] px-4 text-sm font-medium text-white hover:bg-[#B91C1C] disabled:opacity-60 active:scale-[0.98]"
          >
            {isDeleting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>{isDeleting ? 'Deleting…' : 'Delete reading'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
