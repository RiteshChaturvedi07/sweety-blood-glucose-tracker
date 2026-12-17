import { PrismaClient } from '@prisma/client';
import { getEnvConfig } from './env.ts';
import { serviceUnavailable } from './errors.ts';

let prismaInstance: PrismaClient | null = null;
let prismaUrlUsed: string | null = null;

/**
 * Resolves the PostgreSQL connection string strictly by environment:
 * - In test mode, ONLY TEST_DATABASE_URL is used (never falls back to DATABASE_URL).
 * - Outside test mode, DATABASE_URL is used.
 */
export function getActiveDatabaseUrl(): string | undefined {
  const config = getEnvConfig();
  if (config.nodeEnv === 'test') {
    if (
      config.testDatabaseUrl &&
      config.databaseUrl &&
      config.testDatabaseUrl === config.databaseUrl
    ) {
      throw new Error(
        'TEST_DATABASE_URL must point to a separate database from DATABASE_URL.',
      );
    }
    return config.testDatabaseUrl;
  }
  return config.databaseUrl;
}

export function isDatabaseConfigured(): boolean {
  const url = getActiveDatabaseUrl();
  return Boolean(url && url.trim().length > 0);
}

export function getPrismaClient(): PrismaClient {
  const databaseUrl = getActiveDatabaseUrl();
  if (!databaseUrl) {
    const config = getEnvConfig();
    if (config.nodeEnv === 'test') {
      throw serviceUnavailable(
        'TEST_DATABASE_URL is required when running database integration tests.',
      );
    }
    throw serviceUnavailable(
      'PostgreSQL database is not connected. Configure DATABASE_URL to enable live persistence.',
    );
  }

  if (!prismaInstance || prismaUrlUsed !== databaseUrl) {
    prismaUrlUsed = databaseUrl;
    prismaInstance = new PrismaClient({
      datasources: {
        db: { url: databaseUrl },
      },
      log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
    });
  }

  return prismaInstance;
}

export async function disconnectPrisma(): Promise<void> {
  if (prismaInstance) {
    await prismaInstance.$disconnect();
    prismaInstance = null;
    prismaUrlUsed = null;
  }
}
