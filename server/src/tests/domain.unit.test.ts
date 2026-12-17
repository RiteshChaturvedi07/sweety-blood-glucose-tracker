import { describe, expect, it } from 'vitest';
import {
  buildDailyTrend,
  computeSummaryFromAggregate,
  computeSummaryFromValues,
  roundToOneDecimal,
  sortReadingsChronologically,
} from '../services/report.math.ts';
import {
  getDailyRange,
  getMonthToDateRange,
  getPreviousMonthRange,
  getTodayDateString,
  isFutureDateString,
  isLeapYear,
  isValidDateString,
} from '../utils/date.ts';
import { getDuplicateSlotMessage } from '../utils/slots.ts';
import { createReadingSchema } from '../validators/reading.validator.ts';

describe('Calendar date and report range calculations', () => {
  it('validates leap years and calendar dates accurately', () => {
    expect(isLeapYear(2024)).toBe(true);
    expect(isLeapYear(2000)).toBe(true);
    expect(isLeapYear(1900)).toBe(false);
    expect(isLeapYear(2026)).toBe(false);

    expect(isValidDateString('2024-02-29')).toBe(true);
    expect(isValidDateString('2026-02-29')).toBe(false);
    expect(isValidDateString('2026-04-31')).toBe(false);
    expect(isValidDateString('2026-10-15')).toBe(true);
    expect(isValidDateString('15-10-2026')).toBe(false);
  });

  it('computes daily, month-to-date, and previous month ranges for October 15, 2026', () => {
    expect(getDailyRange('2026-10-15')).toEqual({
      startDate: '2026-10-15',
      endDate: '2026-10-15',
    });
    expect(getMonthToDateRange('2026-10-15')).toEqual({
      startDate: '2026-10-01',
      endDate: '2026-10-15',
    });
    expect(getPreviousMonthRange('2026-10-15')).toEqual({
      startDate: '2026-09-01',
      endDate: '2026-09-30',
    });
  });

  it('handles January-to-December year transition in previous month report', () => {
    expect(getPreviousMonthRange('2026-01-10')).toEqual({
      startDate: '2025-12-01',
      endDate: '2025-12-31',
    });
  });

  it('handles leap-year and non-leap-year February lengths', () => {
    expect(getPreviousMonthRange('2024-03-05')).toEqual({
      startDate: '2024-02-01',
      endDate: '2024-02-29',
    });
    expect(getPreviousMonthRange('2026-03-05')).toEqual({
      startDate: '2026-02-01',
      endDate: '2026-02-28',
    });
  });

  it('evaluates Asia/Kolkata calendar today and future dates without UTC drift', () => {
    // 2026-10-15T19:00:00Z is already 2026-10-16 00:30 in Asia/Kolkata (+05:30)
    const utcEvening = new Date('2026-10-15T19:00:00.000Z');
    expect(getTodayDateString('Asia/Kolkata', utcEvening)).toBe('2026-10-16');
    expect(isFutureDateString('2026-10-16', 'Asia/Kolkata', utcEvening)).toBe(false);
    expect(isFutureDateString('2026-10-17', 'Asia/Kolkata', utcEvening)).toBe(true);
  });
});

describe('Reading validation rules', () => {
  it('enforces exact mandatory glucose error messages and boundaries 40 and 600', () => {
    const missing = createReadingSchema.safeParse({
      date: '2026-10-15',
      slot: 'MORNING_FASTING',
      value: '',
    });
    expect(missing.success).toBe(false);
    if (!missing.success) {
      expect(missing.error.issues[0]?.message).toBe('Please enter a glucose value.');
    }

    for (const invalidVal of [39, 601, 112.5, 'abc']) {
      const result = createReadingSchema.safeParse({
        date: '2026-10-15',
        slot: 'AFTER_LUNCH',
        value: invalidVal,
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toBe('Value must be between 40 and 600 mg/dl.');
      }
    }

    expect(
      createReadingSchema.safeParse({
        date: '2026-10-15',
        slot: 'MORNING_FASTING',
        value: 40,
      }).success,
    ).toBe(true);

    expect(
      createReadingSchema.safeParse({
        date: '2026-10-15',
        slot: 'AFTER_DINNER',
        value: 600,
      }).success,
    ).toBe(true);
  });

  it('formats duplicate slot messages dynamically for each slot', () => {
    expect(getDuplicateSlotMessage('AFTER_LUNCH')).toBe(
      'You already have an After lunch reading for this date.',
    );
    expect(getDuplicateSlotMessage('AFTER_BREAKFAST')).toBe(
      'You already have an After breakfast reading for this date.',
    );
    expect(getDuplicateSlotMessage('AFTER_DINNER')).toBe(
      'You already have an After dinner reading for this date.',
    );
    expect(getDuplicateSlotMessage('MORNING_FASTING')).toBe(
      'You already have a Morning (fasting) reading for this date.',
    );
  });
});

describe('Report summary math and chronological ordering', () => {
  it('returns count 0 and null stats for empty datasets', () => {
    expect(computeSummaryFromValues([])).toEqual({
      count: 0,
      highest: null,
      lowest: null,
      average: null,
    });
    expect(
      computeSummaryFromAggregate({ count: 0, max: null, min: null, avg: null }),
    ).toEqual({
      count: 0,
      highest: null,
      lowest: null,
      average: null,
    });
  });

  it('rounds averages accurately to one decimal place', () => {
    expect(roundToOneDecimal(115.05)).toBe(115.1);
    expect(computeSummaryFromValues([100, 101, 101])).toEqual({
      count: 3,
      highest: 101,
      lowest: 100,
      average: 100.7,
    });
    expect(computeSummaryFromValues([128])).toEqual({
      count: 1,
      highest: 128,
      lowest: 128,
      average: 128,
    });
  });

  it('sorts daily readings by chronological slot order and builds real-only daily trends', () => {
    const sorted = sortReadingsChronologically([
      { date: '2026-10-15', slot: 'AFTER_DINNER', value: 140 },
      { date: '2026-10-15', slot: 'MORNING_FASTING', value: 98 },
      { date: '2026-10-15', slot: 'AFTER_LUNCH', value: 152 },
      { date: '2026-10-15', slot: 'AFTER_BREAKFAST', value: 132 },
    ]);

    expect(sorted.map((r) => r.slot)).toEqual([
      'MORNING_FASTING',
      'AFTER_BREAKFAST',
      'AFTER_LUNCH',
      'AFTER_DINNER',
    ]);

    const trend = buildDailyTrend([
      { date: '2026-10-03', value: 120 },
      { date: '2026-10-01', value: 100 },
      { date: '2026-10-01', value: 131 },
    ]);

    // Must not fabricate 2026-10-02
    expect(trend).toEqual([
      { date: '2026-10-01', average: 115.5, highest: 131, lowest: 100, count: 2 },
      { date: '2026-10-03', average: 120, highest: 120, lowest: 120, count: 1 },
    ]);
  });
});

describe('Environment configuration, test DB isolation, and cookie security', () => {
  it('applies Asia/Kolkata and 7d defaults and keeps CLIENT_ORIGIN and TEST_DATABASE_URL optional', async () => {
    const { getEnvConfig } = await import('../utils/env.ts');
    const prevEnv = process.env.NODE_ENV;
    const prevTz = process.env.APP_TIMEZONE;
    const prevExp = process.env.JWT_EXPIRES_IN;
    const prevOrigin = process.env.CLIENT_ORIGIN;
    const prevTestDb = process.env.TEST_DATABASE_URL;

    try {
      process.env.NODE_ENV = 'test';
      process.env.APP_TIMEZONE = '';
      process.env.JWT_EXPIRES_IN = '';
      delete process.env.CLIENT_ORIGIN;
      delete process.env.TEST_DATABASE_URL;

      const config = getEnvConfig(true);
      expect(config.appTimezone).toBe('Asia/Kolkata');
      expect(config.jwtExpiresIn).toBe('7d');
      expect(config.clientOrigins).toEqual([]);
      expect(config.testDatabaseUrl).toBeUndefined();
    } finally {
      process.env.NODE_ENV = prevEnv ?? 'test';
      if (prevTz === undefined) delete process.env.APP_TIMEZONE;
      else process.env.APP_TIMEZONE = prevTz;
      if (prevExp === undefined) delete process.env.JWT_EXPIRES_IN;
      else process.env.JWT_EXPIRES_IN = prevExp;
      if (prevOrigin === undefined) delete process.env.CLIENT_ORIGIN;
      else process.env.CLIENT_ORIGIN = prevOrigin;
      if (prevTestDb === undefined) delete process.env.TEST_DATABASE_URL;
      else process.env.TEST_DATABASE_URL = prevTestDb;
      if (process.env.NODE_ENV === 'test' || process.env.JWT_SECRET) {
        getEnvConfig(true);
      }
    }
  });

  it('never falls back to DATABASE_URL when NODE_ENV=test', async () => {
    const { getEnvConfig } = await import('../utils/env.ts');
    const { getActiveDatabaseUrl } = await import('../utils/prisma.ts');
    const prevEnv = process.env.NODE_ENV;
    const prevDb = process.env.DATABASE_URL;
    const prevTestDb = process.env.TEST_DATABASE_URL;

    try {
      process.env.NODE_ENV = 'test';
      process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/prod_db';
      delete process.env.TEST_DATABASE_URL;
      getEnvConfig(true);

      expect(getActiveDatabaseUrl()).toBeUndefined();

      process.env.TEST_DATABASE_URL = 'postgresql://user:pass@localhost:5432/prod_db';
      getEnvConfig(true);
      expect(() => getActiveDatabaseUrl()).toThrow(
        'TEST_DATABASE_URL must point to a separate database from DATABASE_URL.',
      );
    } finally {
      process.env.NODE_ENV = prevEnv ?? 'test';
      if (prevDb === undefined) delete process.env.DATABASE_URL;
      else process.env.DATABASE_URL = prevDb;
      if (prevTestDb === undefined) delete process.env.TEST_DATABASE_URL;
      else process.env.TEST_DATABASE_URL = prevTestDb;
      if (process.env.NODE_ENV === 'test' || process.env.JWT_SECRET) {
        getEnvConfig(true);
      }
    }
  });

  it('sets Secure, SameSite=None, Partitioned cookies on HTTPS proxy requests and Lax on local HTTP', async () => {
    const { getEnvConfig } = await import('../utils/env.ts');
    const { getAuthCookieOptions } = await import('../services/auth.service.ts');
    const prevEnv = process.env.NODE_ENV;
    const prevJwt = process.env.JWT_SECRET;
    const prevSecure = process.env.COOKIE_SECURE;
    const prevSameSite = process.env.COOKIE_SAME_SITE;

    try {
      process.env.NODE_ENV = 'development';
      process.env.JWT_SECRET = 'test-unit-secret-value-at-least-32-chars';
      delete process.env.COOKIE_SECURE;
      delete process.env.COOKIE_SAME_SITE;
      getEnvConfig(true);

      const httpsReq = {
        secure: false,
        get(header: string) {
          return header.toLowerCase() === 'x-forwarded-proto' ? 'https' : undefined;
        },
      } as unknown as import('express').Request;

      expect(getAuthCookieOptions(httpsReq)).toMatchObject({
        httpOnly: true,
        secure: true,
        sameSite: 'none',
        partitioned: true,
      });

      const httpReq = {
        secure: false,
        get() {
          return undefined;
        },
      } as unknown as import('express').Request;

      expect(getAuthCookieOptions(httpReq)).toMatchObject({
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
      });

      // Even if insecure overrides were present in env, HTTPS proxy requests enforce Secure + SameSite=None + Partitioned
      process.env.COOKIE_SECURE = 'false';
      process.env.COOKIE_SAME_SITE = 'lax';
      getEnvConfig(true);
      expect(getAuthCookieOptions(httpsReq)).toMatchObject({
        httpOnly: true,
        secure: true,
        sameSite: 'none',
        partitioned: true,
      });
    } finally {
      process.env.NODE_ENV = prevEnv ?? 'test';
      if (prevJwt === undefined) delete process.env.JWT_SECRET;
      else process.env.JWT_SECRET = prevJwt;
      if (prevSecure === undefined) delete process.env.COOKIE_SECURE;
      else process.env.COOKIE_SECURE = prevSecure;
      if (prevSameSite === undefined) delete process.env.COOKIE_SAME_SITE;
      else process.env.COOKIE_SAME_SITE = prevSameSite;
      if (process.env.NODE_ENV === 'test' || process.env.JWT_SECRET) {
        getEnvConfig(true);
      }
    }
  });

  it('requires a persistent JWT_SECRET outside test mode without silent ephemeral fallback', async () => {
    const { getEnvConfig, requireJwtSecret } = await import('../utils/env.ts');
    const prevEnv = process.env.NODE_ENV;
    const prevJwt = process.env.JWT_SECRET;

    try {
      process.env.NODE_ENV = 'development';
      delete process.env.JWT_SECRET;
      expect(() => getEnvConfig(true)).toThrow('JWT_SECRET must be configured');

      process.env.NODE_ENV = 'test';
      delete process.env.JWT_SECRET;
      getEnvConfig(true);
      expect(() => requireJwtSecret()).toThrow('JWT_SECRET must be configured');
    } finally {
      process.env.NODE_ENV = prevEnv ?? 'test';
      if (prevJwt === undefined) delete process.env.JWT_SECRET;
      else process.env.JWT_SECRET = prevJwt;
      if (process.env.NODE_ENV === 'test' || process.env.JWT_SECRET) {
        getEnvConfig(true);
      }
    }
  });

  it('allows same-origin requests behind nginx :8080 and Cloud Run proxies while blocking untrusted origins', async () => {
    const { getEnvConfig } = await import('../utils/env.ts');
    const { getAllowedOrigins } = await import('../middleware/csrf.middleware.ts');
    const prevEnv = process.env.NODE_ENV;
    const prevJwt = process.env.JWT_SECRET;

    try {
      process.env.NODE_ENV = 'development';
      process.env.JWT_SECRET = 'test-unit-secret-value-at-least-32-chars';
      getEnvConfig(true);

      const nginxLocalReq = {
        get(header: string) {
          const h = header.toLowerCase();
          if (h === 'x-forwarded-host') return 'localhost';
          if (h === 'host') return 'localhost:3000';
          return undefined;
        },
      } as unknown as import('express').Request;

      const localAllowed = getAllowedOrigins(nginxLocalReq);
      expect(localAllowed.has('http://localhost:8080')).toBe(true);
      expect(localAllowed.has('http://localhost:3000')).toBe(true);
      expect(localAllowed.has('https://evil.example.com')).toBe(false);

      const cloudRunReq = {
        get(header: string) {
          const h = header.toLowerCase();
          if (h === 'x-forwarded-host') return 'ais-dev-example.run.app';
          if (h === 'host') return 'localhost:3000';
          return undefined;
        },
      } as unknown as import('express').Request;

      const cloudAllowed = getAllowedOrigins(cloudRunReq);
      expect(cloudAllowed.has('https://ais-dev-example.run.app')).toBe(true);
      expect(cloudAllowed.has('https://evil.example.com')).toBe(false);
    } finally {
      process.env.NODE_ENV = prevEnv ?? 'test';
      if (prevJwt === undefined) delete process.env.JWT_SECRET;
      else process.env.JWT_SECRET = prevJwt;
      if (process.env.NODE_ENV === 'test' || process.env.JWT_SECRET) {
        getEnvConfig(true);
      }
    }
  });
});
