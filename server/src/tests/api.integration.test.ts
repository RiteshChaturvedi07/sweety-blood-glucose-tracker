import 'dotenv/config';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.ts';
import { getTodayDateString } from '../utils/date.ts';
import { getEnvConfig } from '../utils/env.ts';
import { disconnectPrisma, getPrismaClient } from '../utils/prisma.ts';

process.env.NODE_ENV = 'test';
if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'sweety-integration-test-secret-minimum-32-chars';
}
getEnvConfig(true);

const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
const primaryDatabaseUrl = process.env.DATABASE_URL?.trim();
const hasTestDatabase = Boolean(
  testDatabaseUrl && testDatabaseUrl !== primaryDatabaseUrl,
);

describe.skipIf(!hasTestDatabase)('Sweety REST API Integration Tests (PostgreSQL)', () => {
  const app = createApp();
  const prisma = hasTestDatabase ? getPrismaClient() : null;

  beforeAll(async () => {
    if (!prisma) return;
    await prisma.$connect();
  });

  beforeEach(async () => {
    if (!prisma) return;
    await prisma.reading.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await disconnectPrisma();
  });

  async function registerAndAuthenticate(
    name: string,
    email: string,
    password = 'Password@123',
  ) {
    const agent = request.agent(app);
    const res = await agent
      .post('/api/auth/register')
      .set('X-Requested-With', 'SweetyClient')
      .send({ name, email, password, confirmPassword: password });
    return { agent, res };
  }

  describe('Authentication & Session Security', () => {
    it('registers a user, normalizes email, hashes password with bcrypt, and omits passwordHash', async () => {
      const { res } = await registerAndAuthenticate('Aarav Sharma', '  Aarav.Sharma@Example.COM ');

      expect(res.status).toBe(201);
      expect(res.body.user.email).toBe('aarav.sharma@example.com');
      expect(res.body.user.name).toBe('Aarav Sharma');
      expect(res.body.user.passwordHash).toBeUndefined();
      const setCookieHeader = res.headers['set-cookie'];
      const cookies = Array.isArray(setCookieHeader)
        ? setCookieHeader
        : typeof setCookieHeader === 'string'
          ? [setCookieHeader]
          : [];
      expect(cookies.some((c) => c.includes('sweety_token='))).toBe(true);

      const dbUser = await prisma!.user.findUnique({
        where: { email: 'aarav.sharma@example.com' },
      });
      expect(dbUser).not.toBeNull();
      expect(dbUser!.passwordHash).not.toBe('Password@123');
      expect(await bcrypt.compare('Password@123', dbUser!.passwordHash)).toBe(true);
    });

    it('rejects duplicate email registration regardless of letter casing', async () => {
      await registerAndAuthenticate('First User', 'duplicate@example.com');
      const { res } = await registerAndAuthenticate('Second User', 'DUPLICATE@EXAMPLE.COM');

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EMAIL_ALREADY_EXISTS');
    });

    it('supports successful login and rejects invalid credentials', async () => {
      await registerAndAuthenticate('Meera Nair', 'meera@example.com', 'StrongPass#1');

      const loginOk = await request(app)
        .post('/api/auth/login')
        .set('X-Requested-With', 'SweetyClient')
        .send({ email: 'MEERA@example.com', password: 'StrongPass#1' });
      expect(loginOk.status).toBe(200);
      expect(loginOk.body.user.email).toBe('meera@example.com');
      expect(loginOk.body.user.passwordHash).toBeUndefined();

      const wrongPass = await request(app)
        .post('/api/auth/login')
        .set('X-Requested-With', 'SweetyClient')
        .send({ email: 'meera@example.com', password: 'WrongPassword123' });
      expect(wrongPass.status).toBe(401);

      const missingUser = await request(app)
        .post('/api/auth/login')
        .set('X-Requested-With', 'SweetyClient')
        .send({ email: 'nobody@example.com', password: 'StrongPass#1' });
      expect(missingUser.status).toBe(401);
    });

    it('rejects unauthenticated access to protected endpoints', async () => {
      const endpoints = [
        '/api/auth/me',
        '/api/readings',
        '/api/reports/daily?date=2026-10-15',
        '/api/reports/month-to-date?date=2026-10-15',
        '/api/reports/monthly?date=2026-10-15',
      ];

      for (const path of endpoints) {
        const res = await request(app).get(path);
        expect(res.status).toBe(401);
      }
    });

    it('confirms GET /api/auth/session with a valid cookie, verifies immediate protected access, and clears invalid/logged-out cookies', async () => {
      const { agent, res } = await registerAndAuthenticate('Session Tester', 'session@example.com');
      expect(res.status).toBe(201);

      const sessionRes = await agent.get('/api/auth/session');
      expect(sessionRes.status).toBe(200);
      expect(sessionRes.headers['cache-control']).toContain('no-store');
      expect(sessionRes.body.authenticated).toBe(true);
      expect(sessionRes.body.user.email).toBe('session@example.com');

      const today = getTodayDateString('Asia/Kolkata');
      const createRes = await agent
        .post('/api/readings')
        .set('X-Requested-With', 'SweetyClient')
        .send({ date: today, slot: 'MORNING_FASTING', value: 112 });
      expect(createRes.status).toBe(201);

      const logoutRes = await agent
        .post('/api/auth/logout')
        .set('X-Requested-With', 'SweetyClient');
      expect(logoutRes.status).toBe(200);

      const afterLogoutSession = await agent.get('/api/auth/session');
      expect(afterLogoutSession.status).toBe(200);
      expect(afterLogoutSession.body).toEqual({ authenticated: false, user: null });

      const afterLogoutReadings = await agent.get('/api/readings');
      expect(afterLogoutReadings.status).toBe(401);

      const tamperedSession = await request(app)
        .get('/api/auth/session')
        .set('Cookie', 'sweety_token=tampered.jwt.token');
      expect(tamperedSession.status).toBe(200);
      expect(tamperedSession.body).toEqual({ authenticated: false, user: null });
    });

    it('emits HttpOnly, Secure, SameSite=None, Partitioned cookies on HTTPS reverse-proxy requests', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .set('X-Forwarded-Proto', 'https')
        .set('X-Requested-With', 'SweetyClient')
        .send({
          name: 'Proxy User',
          email: 'proxy@example.com',
          password: 'Password@123',
          confirmPassword: 'Password@123',
        });

      expect(res.status).toBe(201);
      const setCookieHeader = res.headers['set-cookie'];
      const cookies = Array.isArray(setCookieHeader)
        ? setCookieHeader
        : typeof setCookieHeader === 'string'
          ? [setCookieHeader]
          : [];
      const authCookie = cookies.find((c) => c.startsWith('sweety_token=')) || '';
      expect(authCookie).toContain('HttpOnly');
      expect(authCookie).toContain('Secure');
      expect(authCookie).toContain('SameSite=None');
      expect(authCookie).toContain('Partitioned');
    });
  });

  describe('Reading CRUD, Validation, and User Isolation', () => {
    it('creates readings, validates boundary values 40 and 600, and rejects missing/invalid/decimal/future inputs', async () => {
      const { agent } = await registerAndAuthenticate('Rohan', 'rohan@example.com');
      const today = getTodayDateString('Asia/Kolkata');

      // Missing value
      const missingRes = await agent
        .post('/api/readings')
        .set('X-Requested-With', 'SweetyClient')
        .send({ date: today, slot: 'MORNING_FASTING' });
      expect(missingRes.status).toBe(400);
      expect(missingRes.body.error.message).toBe('Please enter a glucose value.');

      // Below 40
      const lowRes = await agent
        .post('/api/readings')
        .set('X-Requested-With', 'SweetyClient')
        .send({ date: today, slot: 'MORNING_FASTING', value: 39 });
      expect(lowRes.status).toBe(400);
      expect(lowRes.body.error.message).toBe('Value must be between 40 and 600 mg/dl.');

      // Above 600
      const highRes = await agent
        .post('/api/readings')
        .set('X-Requested-With', 'SweetyClient')
        .send({ date: today, slot: 'MORNING_FASTING', value: 601 });
      expect(highRes.status).toBe(400);
      expect(highRes.body.error.message).toBe('Value must be between 40 and 600 mg/dl.');

      // Decimal value
      const decimalRes = await agent
        .post('/api/readings')
        .set('X-Requested-With', 'SweetyClient')
        .send({ date: today, slot: 'MORNING_FASTING', value: 112.5 });
      expect(decimalRes.status).toBe(400);
      expect(decimalRes.body.error.message).toBe('Value must be between 40 and 600 mg/dl.');

      // Future date
      const futureRes = await agent
        .post('/api/readings')
        .set('X-Requested-With', 'SweetyClient')
        .send({ date: '2099-01-01', slot: 'MORNING_FASTING', value: 110 });
      expect(futureRes.status).toBe(400);
      expect(futureRes.body.error.message).toBe('Date cannot be in the future.');

      // Exact boundaries 40 and 600
      const minBoundary = await agent
        .post('/api/readings')
        .set('X-Requested-With', 'SweetyClient')
        .send({ date: today, slot: 'MORNING_FASTING', value: 40 });
      expect(minBoundary.status).toBe(201);
      expect(minBoundary.body.reading.value).toBe(40);

      const maxBoundary = await agent
        .post('/api/readings')
        .set('X-Requested-With', 'SweetyClient')
        .send({ date: today, slot: 'AFTER_DINNER', value: 600 });
      expect(maxBoundary.status).toBe(201);
      expect(maxBoundary.body.reading.value).toBe(600);
    });

    it('rejects duplicate slots and enforces maximum 4 readings per day precedence', async () => {
      const { agent } = await registerAndAuthenticate('Priya', 'priya@example.com');
      const date = '2026-10-15';

      await agent
        .post('/api/readings')
        .set('X-Requested-With', 'SweetyClient')
        .send({ date, slot: 'AFTER_LUNCH', value: 145 });

      // Duplicate slot when day is not full
      const dupRes = await agent
        .post('/api/readings')
        .set('X-Requested-With', 'SweetyClient')
        .send({ date, slot: 'AFTER_LUNCH', value: 150 });
      expect(dupRes.status).toBe(409);
      expect(dupRes.body.error.message).toBe(
        'You already have an After lunch reading for this date.',
      );

      // Fill remaining 3 slots
      for (const [slot, value] of [
        ['MORNING_FASTING', 98],
        ['AFTER_BREAKFAST', 132],
        ['AFTER_DINNER', 129],
      ] as const) {
        const res = await agent
          .post('/api/readings')
          .set('X-Requested-With', 'SweetyClient')
          .send({ date, slot, value });
        expect(res.status).toBe(201);
      }

      // 5th reading on a full day must return the max-4-readings message
      const fifthRes = await agent
        .post('/api/readings')
        .set('X-Requested-With', 'SweetyClient')
        .send({ date, slot: 'AFTER_LUNCH', value: 140 });
      expect(fifthRes.status).toBe(409);
      expect(fifthRes.body.error.message).toBe('You can add only 4 readings per day.');
    });

    it('supports editing without changing slot, blocks editing into an occupied slot, and deletes readings', async () => {
      const { agent } = await registerAndAuthenticate('Kabir', 'kabir@example.com');
      const date = '2026-10-14';

      const r1 = await agent
        .post('/api/readings')
        .set('X-Requested-With', 'SweetyClient')
        .send({ date, slot: 'MORNING_FASTING', value: 95 });
      const r2 = await agent
        .post('/api/readings')
        .set('X-Requested-With', 'SweetyClient')
        .send({ date, slot: 'AFTER_LUNCH', value: 148 });

      const r1Id = r1.body.reading.id;

      // Edit value without changing slot
      const editSameSlot = await agent
        .patch(`/api/readings/${r1Id}`)
        .set('X-Requested-With', 'SweetyClient')
        .send({ date, slot: 'MORNING_FASTING', value: 102 });
      expect(editSameSlot.status).toBe(200);
      expect(editSameSlot.body.reading.value).toBe(102);

      // Edit into an already occupied slot
      const editIntoOccupied = await agent
        .patch(`/api/readings/${r1Id}`)
        .set('X-Requested-With', 'SweetyClient')
        .send({ slot: 'AFTER_LUNCH' });
      expect(editIntoOccupied.status).toBe(409);
      expect(editIntoOccupied.body.error.message).toBe(
        'You already have an After lunch reading for this date.',
      );

      // Delete reading
      const delRes = await agent
        .delete(`/api/readings/${r2.body.reading.id}`)
        .set('X-Requested-With', 'SweetyClient');
      expect(delRes.status).toBe(200);

      const fetchDeleted = await agent.get(`/api/readings/${r2.body.reading.id}`);
      expect(fetchDeleted.status).toBe(404);
    });

    it('enforces strict user data isolation so User A cannot view, edit, or delete User B readings', async () => {
      const { agent: agentA } = await registerAndAuthenticate('User A', 'usera@example.com');
      const { agent: agentB } = await registerAndAuthenticate('User B', 'userb@example.com');

      const createdByB = await agentB
        .post('/api/readings')
        .set('X-Requested-With', 'SweetyClient')
        .send({ date: '2026-10-12', slot: 'MORNING_FASTING', value: 118 });
      const bReadingId = createdByB.body.reading.id;

      expect((await agentA.get(`/api/readings/${bReadingId}`)).status).toBe(404);
      expect(
        (
          await agentA
            .patch(`/api/readings/${bReadingId}`)
            .set('X-Requested-With', 'SweetyClient')
            .send({ value: 200 })
        ).status,
      ).toBe(404);
      expect(
        (
          await agentA
            .delete(`/api/readings/${bReadingId}`)
            .set('X-Requested-With', 'SweetyClient')
        ).status,
      ).toBe(404);

      const listA = await agentA.get('/api/readings');
      expect(listA.status).toBe(200);
      expect(listA.body.readings).toHaveLength(0);
    });
  });

  describe('Daily, Month-to-date, and Previous Month Reports', () => {
    it('calculates daily, month-to-date, previous-month, empty reports, rounding, January rollover, and leap years accurately', async () => {
      const { agent } = await registerAndAuthenticate('Ananya', 'ananya@example.com');

      const seedEntries = [
        // Leap-year February 2024
        { date: '2024-02-29', slot: 'MORNING_FASTING', value: 104 },
        // December 2025 for January 2026 transition
        { date: '2025-12-31', slot: 'AFTER_DINNER', value: 155 },
        // September 2026 (previous month relative to Oct 15, 2026)
        { date: '2026-09-01', slot: 'MORNING_FASTING', value: 92 },
        { date: '2026-09-30', slot: 'AFTER_DINNER', value: 160 },
        // October 2026 (month-to-date and daily for Oct 15, 2026)
        { date: '2026-10-01', slot: 'MORNING_FASTING', value: 100 },
        { date: '2026-10-15', slot: 'AFTER_DINNER', value: 101 },
        { date: '2026-10-15', slot: 'MORNING_FASTING', value: 101 },
        // After Oct 15 (must be excluded from Oct 15 month-to-date!)
        { date: '2026-10-16', slot: 'MORNING_FASTING', value: 250 },
      ];

      for (const entry of seedEntries) {
        const res = await agent
          .post('/api/readings')
          .set('X-Requested-With', 'SweetyClient')
          .send(entry);
        expect(res.status).toBe(201);
      }

      // Daily report (Oct 15, 2026) sorted chronologically by slot
      const daily = await agent.get('/api/reports/daily?date=2026-10-15');
      expect(daily.status).toBe(200);
      expect(daily.body.summary).toEqual({
        count: 2,
        highest: 101,
        lowest: 101,
        average: 101,
      });
      expect(daily.body.readings.map((r: { slot: string }) => r.slot)).toEqual([
        'MORNING_FASTING',
        'AFTER_DINNER',
      ]);

      // Month-to-date report (Oct 1–15, 2026): values 100, 101, 101 -> avg 100.7
      const mtd = await agent.get('/api/reports/month-to-date?date=2026-10-15');
      expect(mtd.status).toBe(200);
      expect(mtd.body.startDate).toBe('2026-10-01');
      expect(mtd.body.endDate).toBe('2026-10-15');
      expect(mtd.body.summary).toEqual({
        count: 3,
        highest: 101,
        lowest: 100,
        average: 100.7,
      });

      // Previous month report (Sep 1–30, 2026)
      const prevMonth = await agent.get('/api/reports/monthly?date=2026-10-15');
      expect(prevMonth.status).toBe(200);
      expect(prevMonth.body.startDate).toBe('2026-09-01');
      expect(prevMonth.body.endDate).toBe('2026-09-30');
      expect(prevMonth.body.summary).toEqual({
        count: 2,
        highest: 160,
        lowest: 92,
        average: 126,
      });

      // Empty report behavior
      const empty = await agent.get('/api/reports/daily?date=2026-08-10');
      expect(empty.status).toBe(200);
      expect(empty.body.summary).toEqual({
        count: 0,
        highest: null,
        lowest: null,
        average: null,
      });

      // January -> December year transition
      const janPrev = await agent.get('/api/reports/monthly?date=2026-01-10');
      expect(janPrev.status).toBe(200);
      expect(janPrev.body.startDate).toBe('2025-12-01');
      expect(janPrev.body.endDate).toBe('2025-12-31');
      expect(janPrev.body.summary).toEqual({
        count: 1,
        highest: 155,
        lowest: 155,
        average: 155,
      });

      // Leap-year February 29 handling
      const leapPrev = await agent.get('/api/reports/monthly?date=2024-03-10');
      expect(leapPrev.status).toBe(200);
      expect(leapPrev.body.startDate).toBe('2024-02-01');
      expect(leapPrev.body.endDate).toBe('2024-02-29');
      expect(leapPrev.body.summary).toEqual({
        count: 1,
        highest: 104,
        lowest: 104,
        average: 104,
      });
    });
  });

  describe('Concurrency, Database Constraints, Pagination & CSRF Hardening', () => {
    it('handles concurrent duplicate reading requests cleanly with one 201 and one 409', async () => {
      const { agent } = await registerAndAuthenticate('Concurrent User', 'concurrent@example.com');
      const date = '2026-10-10';

      const [r1, r2] = await Promise.all([
        agent
          .post('/api/readings')
          .set('X-Requested-With', 'SweetyClient')
          .send({ date, slot: 'MORNING_FASTING', value: 112 }),
        agent
          .post('/api/readings')
          .set('X-Requested-With', 'SweetyClient')
          .send({ date, slot: 'MORNING_FASTING', value: 118 }),
      ]);

      const statuses = [r1.status, r2.status].sort();
      expect(statuses).toEqual([201, 409]);

      const failed = r1.status === 409 ? r1 : r2;
      expect(failed.body.error.message).toBe(
        'You already have a Morning (fasting) reading for this date.',
      );

      const savedCount = await prisma!.reading.count({
        where: { date: new Date('2026-10-10T00:00:00.000Z') },
      });
      expect(savedCount).toBe(1);
    });

    it('enforces unique (user_id, date, slot), 4-slot enum cap, and value CHECK [40, 600] directly at the PostgreSQL layer', async () => {
      const { res } = await registerAndAuthenticate('DB Constraint User', 'dbcheck@example.com');
      const userId = res.body.user.id as string;
      const dateObj = new Date('2026-10-11T00:00:00.000Z');

      // Fill all 4 ReadingSlot values directly via Prisma (bypassing service validation)
      for (const slot of [
        'MORNING_FASTING',
        'AFTER_BREAKFAST',
        'AFTER_LUNCH',
        'AFTER_DINNER',
      ] as const) {
        await prisma!.reading.create({
          data: { userId, date: dateObj, slot, value: 120 },
        });
      }

      // PostgreSQL unique index readings_user_date_slot_unique prevents any 5th entry on the same date
      await expect(
        prisma!.reading.create({
          data: { userId, date: dateObj, slot: 'MORNING_FASTING', value: 130 },
        }),
      ).rejects.toMatchObject({ code: 'P2002' });

      // PostgreSQL CHECK constraint readings_value_range_check rejects <40 or >600
      await expect(
        prisma!.$executeRaw`INSERT INTO "readings" ("id", "user_id", "date", "slot", "value", "created_at", "updated_at") VALUES (gen_random_uuid(), ${userId}::uuid, DATE '2026-10-12', 'MORNING_FASTING'::"ReadingSlot", 39, NOW(), NOW())`,
      ).rejects.toThrow(/readings_value_range_check/);

      await expect(
        prisma!.$executeRaw`INSERT INTO "readings" ("id", "user_id", "date", "slot", "value", "created_at", "updated_at") VALUES (gen_random_uuid(), ${userId}::uuid, DATE '2026-10-12', 'MORNING_FASTING'::"ReadingSlot", 601, NOW(), NOW())`,
      ).rejects.toThrow(/readings_value_range_check/);
    });

    it('supports pagination metadata, date/range/slot filters, and rejects invalid startDate > endDate', async () => {
      const { agent } = await registerAndAuthenticate('Pagination User', 'paging@example.com');

      const entries = [
        { date: '2026-10-01', slot: 'MORNING_FASTING', value: 98 },
        { date: '2026-10-02', slot: 'AFTER_BREAKFAST', value: 132 },
        { date: '2026-10-03', slot: 'AFTER_LUNCH', value: 145 },
        { date: '2026-10-04', slot: 'AFTER_DINNER', value: 130 },
        { date: '2026-10-05', slot: 'MORNING_FASTING', value: 102 },
        { date: '2026-10-05', slot: 'AFTER_LUNCH', value: 150 },
        { date: '2026-10-06', slot: 'AFTER_DINNER', value: 128 },
      ];

      for (const entry of entries) {
        expect(
          (
            await agent
              .post('/api/readings')
              .set('X-Requested-With', 'SweetyClient')
              .send(entry)
          ).status,
        ).toBe(201);
      }

      const page1 = await agent.get('/api/readings?page=1&limit=3');
      expect(page1.status).toBe(200);
      expect(page1.body.readings).toHaveLength(3);
      expect(page1.body.pagination).toEqual({
        page: 1,
        limit: 3,
        total: 7,
        totalPages: 3,
        hasNextPage: true,
        hasPrevPage: false,
      });

      const page3 = await agent.get('/api/readings?page=3&limit=3');
      expect(page3.status).toBe(200);
      expect(page3.body.readings).toHaveLength(1);
      expect(page3.body.pagination).toEqual({
        page: 3,
        limit: 3,
        total: 7,
        totalPages: 3,
        hasNextPage: false,
        hasPrevPage: true,
      });

      const slotFiltered = await agent.get('/api/readings?slot=AFTER_LUNCH');
      expect(slotFiltered.status).toBe(200);
      expect(slotFiltered.body.readings).toHaveLength(2);

      const dateFiltered = await agent.get('/api/readings?date=2026-10-05');
      expect(dateFiltered.status).toBe(200);
      expect(dateFiltered.body.readings.map((r: { slot: string }) => r.slot)).toEqual([
        'MORNING_FASTING',
        'AFTER_LUNCH',
      ]);

      const invalidRange = await agent.get('/api/readings?startDate=2026-10-10&endDate=2026-10-01');
      expect(invalidRange.status).toBe(400);
    });

    it('blocks cross-site state-changing requests from untrusted Origin headers', async () => {
      const { agent } = await registerAndAuthenticate('CSRF User', 'csrf@example.com');

      const blockedRes = await agent
        .post('/api/readings')
        .set('Origin', 'https://evil.example.com')
        .set('X-Requested-With', 'SweetyClient')
        .send({ date: '2026-10-15', slot: 'MORNING_FASTING', value: 112 });

      expect(blockedRes.status).toBe(403);
      expect(blockedRes.body.error.code).toBe('CSRF_FORBIDDEN');
    });
  });
});
