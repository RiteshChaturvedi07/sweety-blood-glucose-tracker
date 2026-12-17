import { z } from 'zod';

const optionalNonEmptyString = z.preprocess(
  (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
  z.string().trim().optional(),
);

const envSchema = z.object({
  NODE_ENV: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
    z.enum(['development', 'test', 'production']).default('development'),
  ),
  PORT: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
    z.coerce.number().int().min(1).max(65535).default(4000),
  ),
  DATABASE_URL: optionalNonEmptyString,
  TEST_DATABASE_URL: optionalNonEmptyString,
  APP_TIMEZONE: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
    z.string().trim().default('Asia/Kolkata'),
  ),
  JWT_SECRET: optionalNonEmptyString,
  JWT_EXPIRES_IN: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
    z.string().trim().default('7d'),
  ),
  CLIENT_ORIGIN: optionalNonEmptyString,
  APP_URL: optionalNonEmptyString,
  COOKIE_SECURE: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
    z.enum(['true', 'false']).optional(),
  ),
  COOKIE_SAME_SITE: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
    z.enum(['lax', 'strict', 'none']).optional(),
  ),
});

export interface AppConfig {
  nodeEnv: 'development' | 'test' | 'production';
  port: number;
  databaseUrl: string | undefined;
  testDatabaseUrl: string | undefined;
  appTimezone: string;
  jwtSecret: string | undefined;
  jwtSecretConfigured: boolean;
  jwtExpiresIn: string;
  clientOrigins: string[];
  appOrigin: string | undefined;
  cookieSecure: boolean | undefined;
  cookieSameSite: 'lax' | 'strict' | 'none' | undefined;
}

let cachedConfig: AppConfig | null = null;

function assertValidTimezone(tz: string): string {
  try {
    Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(new Date());
    return tz;
  } catch {
    throw new Error(
      `Invalid APP_TIMEZONE value: "${tz}". Expected an IANA timezone such as "Asia/Kolkata".`,
    );
  }
}

function parseOriginUrl(rawUrl: string | undefined): string | undefined {
  if (!rawUrl) return undefined;
  try {
    return new URL(rawUrl).origin;
  } catch {
    return undefined;
  }
}

export function getEnvConfig(forceReload = false): AppConfig {
  if (cachedConfig && !forceReload) {
    return cachedConfig;
  }

  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Invalid environment configuration: ${issues}`);
  }

  const data = parsed.data;
  const appTimezone = assertValidTimezone(data.APP_TIMEZONE);

  if (data.NODE_ENV !== 'test') {
    if (!data.JWT_SECRET) {
      throw new Error(
        'JWT_SECRET must be configured for persistent authentication. Set JWT_SECRET in your environment or .env file.',
      );
    }
  }

  if (data.NODE_ENV === 'production') {
    if (!data.JWT_SECRET || data.JWT_SECRET.length < 32) {
      throw new Error('JWT_SECRET must be at least 32 characters long in production.');
    }
    if (!data.DATABASE_URL) {
      throw new Error('DATABASE_URL must be configured in production.');
    }
  }

  const jwtSecret = data.JWT_SECRET;
  const jwtSecretConfigured = Boolean(jwtSecret && jwtSecret.length > 0);

  const clientOrigins = data.CLIENT_ORIGIN
    ? data.CLIENT_ORIGIN.split(',')
        .map((origin) => origin.trim())
        .filter(Boolean)
    : [];

  const cookieSecure =
    data.COOKIE_SECURE !== undefined ? data.COOKIE_SECURE === 'true' : undefined;

  cachedConfig = {
    nodeEnv: data.NODE_ENV,
    port: data.PORT,
    databaseUrl: data.DATABASE_URL,
    testDatabaseUrl: data.TEST_DATABASE_URL,
    appTimezone,
    jwtSecret,
    jwtSecretConfigured,
    jwtExpiresIn: data.JWT_EXPIRES_IN,
    clientOrigins,
    appOrigin: parseOriginUrl(data.APP_URL),
    cookieSecure,
    cookieSameSite: data.COOKIE_SAME_SITE,
  };

  return cachedConfig;
}

export function requireJwtSecret(): string {
  const config = getEnvConfig();
  if (!config.jwtSecret) {
    throw new Error(
      'JWT_SECRET must be configured on the server for persistent authentication.',
    );
  }
  return config.jwtSecret;
}
