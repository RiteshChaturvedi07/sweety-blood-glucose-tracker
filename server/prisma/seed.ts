import 'dotenv/config';
import bcrypt from 'bcrypt';
import { PrismaClient, ReadingSlot } from '@prisma/client';
import {
  getDaysInMonth,
  getPreviousMonthYear,
  getTodayDateString,
  parseCalendarDateToUtc,
  formatCalendarDateParts,
} from '../src/utils/date.ts';

const DEMO_EMAIL = 'demo@example.com';
const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD || 'SweetyDemo@123';
const DEMO_NAME = 'Aarav Sharma';

// Deterministic pseudo-random helper so seeded synthetic data is reproducible
function seededOffset(seed: number, span: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  const fraction = x - Math.floor(x);
  return Math.round((fraction - 0.5) * 2 * span);
}

async function seed(): Promise<void> {
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_PRODUCTION_SEED !== 'true') {
    console.error('Refusing to seed a production database. Set ALLOW_PRODUCTION_SEED=true only if intentional.');
    process.exit(1);
  }

  const prisma = new PrismaClient();
  const timezone = process.env.APP_TIMEZONE || 'Asia/Kolkata';

  try {
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

    const user = await prisma.user.upsert({
      where: { email: DEMO_EMAIL },
      update: {
        name: DEMO_NAME,
        passwordHash,
      },
      create: {
        name: DEMO_NAME,
        email: DEMO_EMAIL,
        passwordHash,
      },
    });

    const todayStr = getTodayDateString(timezone);
    const [currentYear, currentMonth, currentDay] = todayStr.split('-').map(Number);
    const prev = getPreviousMonthYear(currentYear, currentMonth);
    const prevDays = getDaysInMonth(prev.year, prev.month);

    const slotBaselines: Array<{ slot: ReadingSlot; base: number; variance: number }> = [
      { slot: ReadingSlot.MORNING_FASTING, base: 102, variance: 14 },
      { slot: ReadingSlot.AFTER_BREAKFAST, base: 138, variance: 22 },
      { slot: ReadingSlot.AFTER_LUNCH, base: 146, variance: 24 },
      { slot: ReadingSlot.AFTER_DINNER, base: 134, variance: 20 },
    ];

    const recordsToUpsert: Array<{ dateStr: string; slot: ReadingSlot; value: number }> = [];

    // Synthetic readings across the previous calendar month (up to 4 slots/day, some partial days)
    for (let day = 1; day <= prevDays; day++) {
      // Skip occasional days to reflect realistic tracking habits
      if (day % 7 === 0) continue;
      const dateStr = formatCalendarDateParts(prev.year, prev.month, day);
      for (let i = 0; i < slotBaselines.length; i++) {
        // Leave occasional slots empty on some days
        if ((day + i) % 5 === 0 && i > 0) continue;
        const { slot, base, variance } = slotBaselines[i];
        const raw = base + seededOffset(prev.month * 100 + day * 10 + i, variance);
        const value = Math.max(65, Math.min(260, raw));
        recordsToUpsert.push({ dateStr, slot, value });
      }
    }

    // Synthetic readings across the current calendar month up to today (never future dates)
    for (let day = 1; day <= currentDay; day++) {
      const dateStr = formatCalendarDateParts(currentYear, currentMonth, day);
      for (let i = 0; i < slotBaselines.length; i++) {
        // On today, seed 3 of 4 slots so the user can immediately try adding the 4th reading
        if (day === currentDay && i === 3) continue;
        if (day !== currentDay && (day + i) % 6 === 0 && i === 2) continue;
        const { slot, base, variance } = slotBaselines[i];
        const raw = base + seededOffset(currentMonth * 100 + day * 10 + i, variance);
        const value = Math.max(65, Math.min(260, raw));
        recordsToUpsert.push({ dateStr, slot, value });
      }
    }

    for (const record of recordsToUpsert) {
      const dateObj = parseCalendarDateToUtc(record.dateStr);
      await prisma.reading.upsert({
        where: {
          userId_date_slot: {
            userId: user.id,
            date: dateObj,
            slot: record.slot,
          },
        },
        update: {
          value: record.value,
        },
        create: {
          userId: user.id,
          date: dateObj,
          slot: record.slot,
          value: record.value,
        },
      });
    }

    console.log(
      `Seeded synthetic demo account (${DEMO_EMAIL}) with ${recordsToUpsert.length} readings across ${prev.year}-${String(prev.month).padStart(2, '0')} and ${currentYear}-${String(currentMonth).padStart(2, '0')} (timezone: ${timezone}).`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

seed().catch((error) => {
  console.error('Database seed failed:', error);
  process.exit(1);
});
