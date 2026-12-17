import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { DailySlotChart, GlucoseTrendChart } from '../components/GlucoseTrendChart';
import { SummaryStatGrid } from '../components/SummaryStatGrid';
import type { DailyTrendPoint, Reading } from '../types/index';

vi.mock('recharts', async () => {
  const actual = await vi.importActual<typeof import('recharts')>('recharts');
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: ReactNode }) => (
      <div style={{ width: 640, height: 260 }} data-testid="mock-responsive-container">
        {children}
      </div>
    ),
  };
});

describe('SummaryStatGrid & Glucose Charts', () => {
  it('formats summary averages to exactly one decimal place and renders empty states cleanly', () => {
    const { rerender } = render(
      <SummaryStatGrid
        periodLabel="Daily"
        summary={{ count: 3, highest: 148, lowest: 96, average: 115 }}
      />,
    );

    expect(screen.getByText('148')).toBeInTheDocument();
    expect(screen.getByText('96')).toBeInTheDocument();
    expect(screen.getByText('115.0')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();

    rerender(
      <SummaryStatGrid
        periodLabel="Daily"
        summary={{ count: 0, highest: null, lowest: null, average: null }}
      />,
    );

    expect(screen.getAllByText('—')).toHaveLength(3);
    expect(screen.getByText('0')).toBeInTheDocument();
    expect(screen.getByText('entries')).toBeInTheDocument();
  });

  it('renders trend and slot charts strictly from real points and shows empty placeholders when empty', () => {
    const { rerender } = render(<GlucoseTrendChart data={[]} />);
    expect(screen.getByText('No trend data yet')).toBeInTheDocument();

    const realTrend: DailyTrendPoint[] = [
      { date: '2026-10-01', average: 110.5, highest: 121, lowest: 100, count: 2 },
      { date: '2026-10-04', average: 130, highest: 130, lowest: 130, count: 1 },
    ];

    rerender(<GlucoseTrendChart data={realTrend} />);
    expect(screen.getByTestId('glucose-trend-chart')).toBeInTheDocument();
    expect(screen.getByTestId('mock-responsive-container')).toBeInTheDocument();

    const readings: Reading[] = [
      {
        id: '11111111-1111-4111-8111-111111111111',
        date: '2026-10-15',
        slot: 'MORNING_FASTING',
        value: 102,
        createdAt: '2026-10-15T06:00:00.000Z',
        updatedAt: '2026-10-15T06:00:00.000Z',
      },
      {
        id: '22222222-2222-4222-8222-222222222222',
        date: '2026-10-15',
        slot: 'AFTER_LUNCH',
        value: 146,
        createdAt: '2026-10-15T09:00:00.000Z',
        updatedAt: '2026-10-15T09:00:00.000Z',
      },
    ];

    const { rerender: rerenderSlot } = render(<DailySlotChart readings={[]} />);
    expect(screen.getByText('No readings for this day')).toBeInTheDocument();

    rerenderSlot(<DailySlotChart readings={readings} />);
    expect(screen.getByTestId('daily-slot-chart')).toBeInTheDocument();
  });
});
