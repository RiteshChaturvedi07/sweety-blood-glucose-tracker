export type ReadingSlotKey =
  | 'MORNING_FASTING'
  | 'AFTER_BREAKFAST'
  | 'AFTER_LUNCH'
  | 'AFTER_DINNER';

export const READING_SLOTS: readonly ReadingSlotKey[] = [
  'MORNING_FASTING',
  'AFTER_BREAKFAST',
  'AFTER_LUNCH',
  'AFTER_DINNER',
] as const;

export const SLOT_LABELS: Record<ReadingSlotKey, string> = {
  MORNING_FASTING: 'Morning (fasting)',
  AFTER_BREAKFAST: 'After breakfast',
  AFTER_LUNCH: 'After lunch',
  AFTER_DINNER: 'After dinner',
};

export const SLOT_ORDER: Record<ReadingSlotKey, number> = {
  MORNING_FASTING: 0,
  AFTER_BREAKFAST: 1,
  AFTER_LUNCH: 2,
  AFTER_DINNER: 3,
};

export const MAX_READINGS_PER_DAY = 4;
export const MIN_GLUCOSE_VALUE = 40;
export const MAX_GLUCOSE_VALUE = 600;

export function getSlotLabel(slot: ReadingSlotKey): string {
  return SLOT_LABELS[slot];
}

export function getDuplicateSlotMessage(slot: ReadingSlotKey): string {
  const label = getSlotLabel(slot);
  const article = /^[aeiou]/i.test(label) ? 'an' : 'a';
  return `You already have ${article} ${label} reading for this date.`;
}

export function isReadingSlot(value: unknown): value is ReadingSlotKey {
  return typeof value === 'string' && READING_SLOTS.includes(value as ReadingSlotKey);
}
