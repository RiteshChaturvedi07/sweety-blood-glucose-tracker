import type { ReportSummary } from '../types/index';
import { formatAverage } from '../utils/slots';

interface SummaryStatGridProps {
  summary: ReportSummary | null;
  isLoading?: boolean;
  periodLabel?: string;
}

export function SummaryStatGrid({
  summary,
  isLoading = false,
  periodLabel,
}: SummaryStatGridProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-3.5" aria-busy="true">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="bg-white dark:bg-[#111E1A] rounded-xl border border-[#E2EAE6] dark:border-[#20342D] p-4 space-y-2.5 animate-pulse"
          >
            <div className="h-3.5 w-24 rounded bg-[#EDF2EF] dark:bg-[#1B2D27]" />
            <div className="h-7 w-20 rounded bg-[#EDF2EF] dark:bg-[#1B2D27]" />
          </div>
        ))}
      </div>
    );
  }

  const hasReadings = Boolean(summary && summary.count > 0);

  const items = [
    {
      label: 'Highest reading',
      value: hasReadings && summary?.highest !== null ? String(summary?.highest) : '—',
      unit: hasReadings ? 'mg/dl' : undefined,
      accent: false,
    },
    {
      label: 'Lowest reading',
      value: hasReadings && summary?.lowest !== null ? String(summary?.lowest) : '—',
      unit: hasReadings ? 'mg/dl' : undefined,
      accent: false,
    },
    {
      label: 'Average reading',
      value: hasReadings ? formatAverage(summary?.average ?? null) : '—',
      unit: hasReadings ? 'mg/dl' : undefined,
      accent: hasReadings,
    },
    {
      label: 'Total readings',
      value: String(summary?.count ?? 0),
      unit: summary?.count === 1 ? 'entry' : 'entries',
      accent: false,
    },
  ];

  return (
    <section aria-label={periodLabel ? `${periodLabel} statistics` : 'Glucose statistics'}>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-3.5">
        {items.map((item) => (
          <div
            key={item.label}
            className="bg-white dark:bg-[#111E1A] rounded-xl border border-[#E2EAE6] dark:border-[#20342D] px-4 py-3.5 sm:px-4.5 sm:py-4 flex flex-col justify-between gap-2"
          >
            <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">{item.label}</p>
            <div className="flex items-baseline gap-1.5">
              <span
                className={`text-2xl sm:text-[26px] font-semibold tracking-tight tabular-nums leading-none ${
                  item.accent
                    ? 'text-[#047857] dark:text-[#34D399]'
                    : 'text-[#142D27] dark:text-[#EAF4F0]'
                }`}
              >
                {item.value}
              </span>
              {item.unit && (
                <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                  {item.unit}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
