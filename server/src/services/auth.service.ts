import bcrypt from 'bcrypt';
import type { CookieOptions, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { Prisma } from '@prisma/client';
import { AUTH_COOKIE_NAME } from '../middleware/auth.middleware.ts';
import { getEnvConfig, requireJwtSecret } from '../utils/env.ts';
import { conflict, serviceUnavailable, unauthorized } from '../utils/errors.ts';
import { getPrismaClient } from '../utils/prisma.ts';
import type { LoginInput, RegisterInput } from '../validators/auth.validator.ts';

const BCRYPT_ROUNDS = 12;

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

function toPublicUser(user: {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
}): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt.toISOString(),
  };
}

function parseExpiresInMs(expiresIn: string): number {
  const match = /^(\d+)([smhd])$/.exec(expiresIn.trim());
  if (!match) {
    return 7 * 24 * 60 * 60 * 1000;
  }
  const amount = Number(match[1]);
  const unit = match[2];
  const multipliers: Record<string, number> = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  return amount * (multipliers[unit] || 24 * 60 * 60 * 1000);
}

function isHttpsRequest(req?: Request): boolean {
  if (!req) return false;
  if (req.secure) return true;
  const forwardedProto = req.get('x-forwarded-proto');
  if (!forwardedProto) return false;
  return forwardedProto.split(',')[0].trim().toLowerCase() === 'https';
}

export function signAuthToken(user: { id: string; email: string }): string {
  const config = getEnvConfig();
  let jwtSecret: string;
  try {
    jwtSecret = requireJwtSecret();
  } catch {
    throw serviceUnavailable(
      'Server authentication is not configured (missing JWT_SECRET).',
    );
  }
  return jwt.sign(
    { sub: user.id, email: user.email },
    jwtSecret,
    { expiresIn: config.jwtExpiresIn as jwt.SignOptions['expiresIn'] },
  );
}

export function getAuthCookieOptions(req?: Request): CookieOptions {
  const config = getEnvConfig();
  const https = isHttpsRequest(req);

  // Over HTTPS (e.g. AI Studio iframe preview), Secure + SameSite=None + Partitioned
  // are required so browsers store and send the HttpOnly cookie inside embedded iframes.
  const secure = https ? true : (config.cookieSecure ?? config.nodeEnv === 'production');

  const sameSite: 'lax' | 'strict' | 'none' = https
    ? (config.cookieSameSite === 'strict' ? 'strict' : 'none')
    : (config.cookieSameSite ?? 'lax');

  const options: CookieOptions = {
    httpOnly: true,
    secure,
    sameSite,
    path: '/',
    maxAge: parseExpiresInMs(config.jwtExpiresIn),
  };

  if (secure && sameSite === 'none') {
    options.partitioned = true;
  }

  return options;
}

export function setAuthCookie(res: Response, token: string, req?: Request): void {
  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions(req));
}

export function clearAuthCookie(res: Response, req?: Request): void {
  const options = getAuthCookieOptions(req);
  delete options.maxAge;
  res.clearCookie(AUTH_COOKIE_NAME, options);
}

export async function getSessionUserFromToken(token: string | undefined): Promise<PublicUser | null> {
  if (!token) return null;

  let jwtSecret: string;
  try {
    jwtSecret = requireJwtSecret();
  } catch {
    return null;
  }

  let userId: string;
  try {
    const decoded = jwt.verify(token, jwtSecret);
    if (typeof decoded !== 'object' || decoded === null || typeof decoded.sub !== 'string') {
      return null;
    }
    userId = decoded.sub;
  } catch {
    return null;
  }

  const prisma = getPrismaClient();
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
    },
  });

  return user ? toPublicUser(user) : null;
}

export async function registerUser(input: RegisterInput): Promise<{ user: PublicUser; token: string }> {
  const prisma = getPrismaClient();

  const existing = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });

  if (existing) {
    throw conflict('An account with this email address already exists.', 'EMAIL_ALREADY_EXISTS');
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

  try {
    const created = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash,
      },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
      },
    });

    const token = signAuthToken(created);
    return { user: toPublicUser(created), token };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw conflict('An account with this email address already exists.', 'EMAIL_ALREADY_EXISTS');
    }
    throw error;
  }
}

export async function loginUser(input: LoginInput): Promise<{ user: PublicUser; token: string }> {
  const prisma = getPrismaClient();

  const user = await prisma.user.findUnique({
    where: { email: input.email },
    select: {
      id: true,
      name: true,
      email: true,
      passwordHash: true,
      createdAt: true,
    },
  });

  if (!user) {
    // Perform a dummy bcrypt comparison to reduce user-enumeration timing differences
    await bcrypt.compare(input.password, '$2b$12$C6UzMDM.H6dfI/f/IKcEeO6N8aJ0uM2D8V9L4xY0y2k7xH9nR8l1W');
    throw unauthorized('Invalid email address or password.');
  }

  const isPasswordValid = await bcrypt.compare(input.password, user.passwordHash);
  if (!isPasswordValid) {
    throw unauthorized('Invalid email address or password.');
  }

  const token = signAuthToken(user);
  return { user: toPublicUser(user), token };
}
