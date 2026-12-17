import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { DailyTrendPoint, Reading } from '../types/index';
import { formatChartDate, formatMediumDate } from '../utils/date';
import { SLOT_LABELS, SLOT_SHORT_LABELS } from '../utils/slots';

function shouldAnimateCharts(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

interface TrendChartProps {
  data: DailyTrendPoint[];
  emptyTitle?: string;
  emptyDescription?: string;
  height?: number;
}

export function GlucoseTrendChart({
  data,
  emptyTitle = 'No trend data yet',
  emptyDescription = 'Add glucose readings to see your recorded daily averages over time.',
  height = 250,
}: TrendChartProps) {
  if (data.length === 0) {
    return (
      <div
        className="flex flex-col items-center justify-center text-center px-6 py-10 rounded-xl bg-[#F8FAF9] dark:bg-[#14221D] border border-dashed border-[#D6E2DC] dark:border-[#243B33]"
        style={{ minHeight: height }}
      >
        <p className="text-sm font-semibold text-[#142D27] dark:text-[#EAF4F0]">{emptyTitle}</p>
        <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1 max-w-xs">
          {emptyDescription}
        </p>
      </div>
    );
  }

  const chartData = data.map((point) => ({
    ...point,
    label: formatChartDate(point.date),
  }));

  const animate = shouldAnimateCharts();

  return (
    <div
      style={{ height }}
      className="relative w-full min-w-0 overflow-hidden"
      data-testid="glucose-trend-chart"
    >
      <div className="absolute inset-0">
        <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 10, right: 16, left: -4, bottom: 2 }}>
          <defs>
            <linearGradient id="sweetyTrendGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--sweety-chart-line)" stopOpacity={0.18} />
              <stop offset="100%" stopColor="var(--sweety-chart-line)" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="var(--sweety-chart-grid)"
            vertical={false}
          />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 12, fill: 'var(--sweety-chart-tick)' }}
            tickLine={false}
            axisLine={{ stroke: 'var(--sweety-chart-axis)' }}
            minTickGap={16}
          />
          <YAxis
            domain={['auto', 'auto']}
            tick={{ fontSize: 12, fill: 'var(--sweety-chart-tick)' }}
            tickLine={false}
            axisLine={false}
            width={48}
            unit=" "
          />
          <Legend
            verticalAlign="top"
            align="right"
            iconType="circle"
            iconSize={8}
            wrapperStyle={{ fontSize: '12px', color: 'var(--sweety-muted)', paddingBottom: '6px' }}
          />
          <Tooltip
            cursor={{ stroke: 'var(--sweety-chart-axis)', strokeWidth: 1 }}
            content={({ active, payload }) => {
              if (!active || !payload || payload.length === 0) return null;
              const point = payload[0].payload as DailyTrendPoint;
              return (
                <div className="bg-white dark:bg-[#162621] border border-[#E2EAE6] dark:border-[#2B453C] rounded-xl shadow-md px-3.5 py-2.5 text-xs space-y-1">
                  <p className="font-semibold text-[#142D27] dark:text-[#EAF4F0]">
                    {formatMediumDate(point.date)}
                  </p>
                  <p className="text-[#047857] dark:text-[#34D399] font-medium tabular-nums">
                    Average: {point.average.toFixed(1)} mg/dl
                  </p>
                  <p className="text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                    Range: {point.lowest} – {point.highest} mg/dl · {point.count}{' '}
                    {point.count === 1 ? 'reading' : 'readings'}
                  </p>
                </div>
              );
            }}
          />
          <Area
            type="monotone"
            dataKey="average"
            name="Daily average (mg/dl)"
            stroke="var(--sweety-chart-line)"
            strokeWidth={2.4}
            fill="url(#sweetyTrendGradient)"
            dot={{
              r: 3.5,
              fill: 'var(--sweety-chart-dot-fill)',
              stroke: 'var(--sweety-chart-line)',
              strokeWidth: 2,
            }}
            activeDot={{
              r: 5.5,
              fill: 'var(--sweety-chart-line)',
              stroke: '#D1FAE5',
              strokeWidth: 3,
            }}
            connectNulls={false}
            isAnimationActive={animate}
            animationDuration={450}
          />
        </AreaChart>
      </ResponsiveContainer>
      </div>
    </div>
  );
}

interface DailySlotChartProps {
  readings: Reading[];
  height?: number;
}

export function DailySlotChart({ readings, height = 240 }: DailySlotChartProps) {
  if (readings.length === 0) {
    return (
      <div
        className="flex flex-col items-center justify-center text-center px-6 py-10 rounded-xl bg-[#F8FAF9] dark:bg-[#14221D] border border-dashed border-[#D6E2DC] dark:border-[#243B33]"
        style={{ minHeight: height }}
      >
        <p className="text-sm font-semibold text-[#142D27] dark:text-[#EAF4F0]">
          No readings for this day
        </p>
        <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1 max-w-xs">
          Recorded slot readings for the selected date will appear here.
        </p>
      </div>
    );
  }

  const chartData = readings.map((reading) => ({
    slot: reading.slot,
    shortLabel: SLOT_SHORT_LABELS[reading.slot],
    fullLabel: SLOT_LABELS[reading.slot],
    value: reading.value,
  }));

  const animate = shouldAnimateCharts();

  return (
    <div
      style={{ height }}
      className="relative w-full min-w-0 overflow-hidden"
      data-testid="daily-slot-chart"
    >
      <div className="absolute inset-0">
        <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 10, right: 16, left: -4, bottom: 2 }}>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="var(--sweety-chart-grid)"
            vertical={false}
          />
          <XAxis
            dataKey="shortLabel"
            tick={{ fontSize: 12, fill: 'var(--sweety-chart-tick)' }}
            tickLine={false}
            axisLine={{ stroke: 'var(--sweety-chart-axis)' }}
          />
          <YAxis
            domain={[0, 'auto']}
            tick={{ fontSize: 12, fill: 'var(--sweety-chart-tick)' }}
            tickLine={false}
            axisLine={false}
            width={48}
          />
          <Legend
            verticalAlign="top"
            align="right"
            iconType="square"
            iconSize={8}
            wrapperStyle={{ fontSize: '12px', color: 'var(--sweety-muted)', paddingBottom: '6px' }}
          />
          <Tooltip
            cursor={{ fill: 'var(--sweety-chart-cursor)' }}
            content={({ active, payload }) => {
              if (!active || !payload || payload.length === 0) return null;
              const item = payload[0].payload as { fullLabel: string; value: number };
              return (
                <div className="bg-white dark:bg-[#162621] border border-[#E2EAE6] dark:border-[#2B453C] rounded-xl shadow-md px-3.5 py-2.5 text-xs">
                  <p className="font-semibold text-[#142D27] dark:text-[#EAF4F0]">
                    {item.fullLabel}
                  </p>
                  <p className="text-[#047857] dark:text-[#34D399] font-medium tabular-nums mt-0.5">
                    {item.value} mg/dl
                  </p>
                </div>
              );
            }}
          />
          <Bar
            dataKey="value"
            name="Recorded glucose (mg/dl)"
            fill="var(--sweety-chart-line)"
            radius={[6, 6, 0, 0]}
            maxBarSize={44}
            isAnimationActive={animate}
            animationDuration={400}
          />
        </BarChart>
      </ResponsiveContainer>
      </div>
    </div>
  );
}
