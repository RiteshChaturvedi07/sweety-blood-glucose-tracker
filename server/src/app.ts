import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { csrfProtection, getAllowedOrigins } from './middleware/csrf.middleware.ts';
import { errorHandler } from './middleware/errorHandler.ts';
import { authRouter } from './routes/auth.routes.ts';
import { readingRouter } from './routes/reading.routes.ts';
import { reportRouter } from './routes/report.routes.ts';
import { getEnvConfig } from './utils/env.ts';
import { notFound } from './utils/errors.ts';
import { getPrismaClient, isDatabaseConfigured } from './utils/prisma.ts';

function sanitizeHealthError(err: unknown): string {
  if (!(err instanceof Error)) return 'UNKNOWN_ERROR';
  const code = (err as { code?: unknown }).code;
  if (typeof code === 'string' && code.length > 0) {
    return code;
  }
  return err.name || 'DATABASE_ERROR';
}

export function createApp(): Express {
  const config = getEnvConfig();
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      frameguard: false,
      crossOriginOpenerPolicy: false,
      crossOriginResourcePolicy: false,
    }),
  );

  app.use(
    cors((req, callback) => {
      const origin = req.get('origin');
      if (!origin) {
        callback(null, { origin: false, credentials: true });
        return;
      }

      const allowedOrigins = getAllowedOrigins(req);
      if (allowedOrigins.has(origin)) {
        callback(null, { origin: true, credentials: true });
        return;
      }

      callback(null, { origin: false });
    }),
  );

  app.use(express.json({ limit: '64kb' }));
  app.use(cookieParser());
  app.use('/api', csrfProtection);

  app.get('/api/health', async (_req, res) => {
    if (!isDatabaseConfigured()) {
      res.status(200).json({
        status: 'degraded',
        database: 'not_configured',
        timezone: config.appTimezone,
        timestamp: new Date().toISOString(),
      });
      return;
    }

    try {
      const prisma = getPrismaClient();
      await prisma.$queryRaw`SELECT 1`;
      const tables = await prisma.$queryRaw<
        Array<{ users_table: string | null; readings_table: string | null }>
      >`SELECT to_regclass('public.users')::text AS users_table, to_regclass('public.readings')::text AS readings_table`;
      const migrationsApplied = Boolean(
        tables[0]?.users_table && tables[0]?.readings_table,
      );

      res.status(200).json({
        status: 'ok',
        database: 'connected',
        migrations: migrationsApplied ? 'applied' : 'pending',
        authConfigured: config.jwtSecretConfigured,
        timezone: config.appTimezone,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      console.error('Database health check failed:', sanitizeHealthError(err));
      res.status(503).json({
        status: 'error',
        database: 'disconnected',
        reason: sanitizeHealthError(err),
        timezone: config.appTimezone,
        timestamp: new Date().toISOString(),
      });
    }
  });

  app.use('/api/auth', authRouter);
  app.use('/api/readings', readingRouter);
  app.use('/api/reports', reportRouter);

  app.use('/api', (_req, _res, next) => {
    next(notFound('API endpoint not found.'));
  });

  app.use(errorHandler);

  return app;
}
