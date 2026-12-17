interface SweetyLogoProps {
  compact?: boolean;
  showTagline?: boolean;
  tone?: 'default' | 'inverted';
}

export function SweetyIcon({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sweety-emblem-bg" x1="4" y1="3" x2="32" y2="33" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="55%" stopColor="#059669" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
      </defs>
      <rect width="36" height="36" rx="10" fill="url(#sweety-emblem-bg)" />
      <rect
        x="0.5"
        y="0.5"
        width="35"
        height="35"
        rx="9.5"
        stroke="#FFFFFF"
        strokeOpacity="0.16"
      />
      <path
        d="M18 6.8C18 6.8 10.2 14.9 10.2 21C10.2 25.3 13.7 28.8 18 28.8C22.3 28.8 25.8 25.3 25.8 21C25.8 14.9 18 6.8 18 6.8Z"
        fill="#D1FAE5"
        fillOpacity="0.22"
        stroke="#FFFFFF"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M18 16.2V23.8M14.2 20H21.8"
        stroke="#FFFFFF"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SweetyLogo({
  compact = false,
  showTagline = false,
  tone = 'default',
}: SweetyLogoProps) {
  const titleColor =
    tone === 'inverted' ? 'text-white' : 'text-[#142D27] dark:text-[#EAF4F0]';
  const taglineColor =
    tone === 'inverted' ? 'text-[#A7F3D0]' : 'text-[#64748B] dark:text-[#94A3B8]';

  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <SweetyIcon className="h-8 w-8 shrink-0" />
      {!compact && (
        <div className="min-w-0">
          <span
            className={`block font-semibold tracking-tight text-lg leading-tight whitespace-nowrap ${titleColor}`}
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Sweety
          </span>
          {showTagline && (
            <span className={`block text-xs truncate ${taglineColor}`}>
              A little care, every day.
            </span>
          )}
        </div>
      )}
    </div>
  );
}
