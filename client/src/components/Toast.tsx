import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { useEffect } from 'react';

export interface ToastMessage {
  id: number;
  type: 'success' | 'error';
  text: string;
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(onDismiss, 4200);
    return () => window.clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;

  const isSuccess = toast.type === 'success';

  return (
    <div
      key={toast.id}
      role="status"
      aria-live="polite"
      className="sweety-toast-in fixed bottom-16 lg:bottom-6 right-4 lg:right-6 z-50 max-w-sm w-[calc(100%-2rem)]"
    >
      <div
        className={`flex items-start gap-3 rounded-xl border px-4 py-3 shadow-md bg-white dark:bg-[#162621] ${
          isSuccess
            ? 'border-[#A7F3D0] dark:border-[#059669]/40 text-[#142D27] dark:text-[#EAF4F0]'
            : 'border-[#FECACA] dark:border-[#DC2626]/40 text-[#991B1B] dark:text-[#FCA5A5]'
        }`}
      >
        {isSuccess ? (
          <CheckCircle2
            className="h-5 w-5 text-[#059669] dark:text-[#34D399] shrink-0 mt-0.5"
            aria-hidden="true"
          />
        ) : (
          <AlertCircle
            className="h-5 w-5 text-[#DC2626] dark:text-[#F87171] shrink-0 mt-0.5"
            aria-hidden="true"
          />
        )}
        <p className="text-sm font-medium flex-1 leading-snug">{toast.text}</p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="text-[#64748B] dark:text-[#94A3B8] hover:text-[#142D27] dark:hover:text-[#EAF4F0] p-0.5 rounded-md shrink-0"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
