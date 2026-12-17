import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme, type ThemePreference } from '../context/ThemeContext';

const THEME_OPTIONS: Array<{
  value: ThemePreference;
  label: string;
  icon: typeof Sun;
}> = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
];

interface ThemeToggleProps {
  variant?: 'segmented' | 'compact';
  collapsed?: boolean;
}

export function ThemeToggle({ variant = 'segmented', collapsed = false }: ThemeToggleProps) {
  const { theme, setTheme, cycleTheme } = useTheme();
  const activeOption = THEME_OPTIONS.find((opt) => opt.value === theme) ?? THEME_OPTIONS[2];
  const ActiveIcon = activeOption.icon;

  if (variant === 'compact' || collapsed) {
    return (
      <button
        type="button"
        onClick={cycleTheme}
        aria-label={`Theme: ${activeOption.label}. Click to switch theme`}
        title={`Theme: ${activeOption.label}`}
        className="h-9 w-9 inline-flex items-center justify-center rounded-xl border border-[#E2EAE6] dark:border-[#233831] bg-white dark:bg-[#111E1A] text-[#475569] dark:text-[#94A3B8] hover:text-[#142D27] dark:hover:text-[#EAF4F0] hover:bg-[#F5F8F6] dark:hover:bg-[#162621] active:scale-[0.97]"
      >
        <ActiveIcon className="h-4 w-4" aria-hidden="true" />
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label="Theme appearance"
      className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#F5F8F6] dark:bg-[#0D1A16] border border-[#E2EAE6] dark:border-[#20342D]"
    >
      {THEME_OPTIONS.map(({ value, label, icon: Icon }) => {
        const isSelected = theme === value;
        return (
          <button
            key={value}
            type="button"
            onClick={() => setTheme(value)}
            aria-pressed={isSelected}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium whitespace-nowrap ${
              isSelected
                ? 'bg-white dark:bg-[#172A24] text-[#142D27] dark:text-[#EAF4F0] shadow-xs'
                : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#142D27] dark:hover:text-[#EAF4F0]'
            }`}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
