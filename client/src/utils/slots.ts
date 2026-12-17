import type { ReadingSlot } from '../types/index';

export const READING_SLOTS: readonly ReadingSlot[] = [
  'MORNING_FASTING',
  'AFTER_BREAKFAST',
  'AFTER_LUNCH',
  'AFTER_DINNER',
] as const;

export const SLOT_LABELS: Record<ReadingSlot, string> = {
  MORNING_FASTING: 'Morning (fasting)',
  AFTER_BREAKFAST: 'After breakfast',
  AFTER_LUNCH: 'After lunch',
  AFTER_DINNER: 'After dinner',
};

export const SLOT_SHORT_LABELS: Record<ReadingSlot, string> = {
  MORNING_FASTING: 'Morning',
  AFTER_BREAKFAST: 'Breakfast',
  AFTER_LUNCH: 'Lunch',
  AFTER_DINNER: 'Dinner',
};

export const SLOT_DESCRIPTIONS: Record<ReadingSlot, string> = {
  MORNING_FASTING: 'Before first meal of the day',
  AFTER_BREAKFAST: 'Post-meal morning check',
  AFTER_LUNCH: 'Post-meal midday check',
  AFTER_DINNER: 'Post-meal evening check',
};

export const MIN_GLUCOSE_VALUE = 40;
export const MAX_GLUCOSE_VALUE = 600;
export const MAX_READINGS_PER_DAY = 4;

export function getSlotLabel(slot: ReadingSlot): string {
  return SLOT_LABELS[slot];
}

export function formatAverage(average: number | null): string {
  if (average === null) {
    return '—';
  }
  return average.toFixed(1);
}
