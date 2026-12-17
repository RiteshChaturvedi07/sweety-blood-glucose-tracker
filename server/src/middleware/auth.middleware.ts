import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { requireJwtSecret } from '../utils/env.ts';
import { serviceUnavailable, unauthorized } from '../utils/errors.ts';
import { getPrismaClient } from '../utils/prisma.ts';

export const AUTH_COOKIE_NAME = 'sweety_token';

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

interface JwtPayload {
  sub: string;
  email: string;
}

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const token = req.cookies?.[AUTH_COOKIE_NAME];
    if (!token || typeof token !== 'string') {
      throw unauthorized('Please sign in to continue.');
    }

    let jwtSecret: string;
    try {
      jwtSecret = requireJwtSecret();
    } catch {
      throw serviceUnavailable(
        'Server authentication is not configured (missing JWT_SECRET).',
      );
    }

    let payload: JwtPayload;
    try {
      const decoded = jwt.verify(token, jwtSecret);
      if (typeof decoded !== 'object' || decoded === null || typeof decoded.sub !== 'string') {
        throw unauthorized('Your session is invalid. Please sign in again.');
      }
      payload = decoded as JwtPayload;
    } catch {
      throw unauthorized('Your session has expired or is invalid. Please sign in again.');
    }

    const prisma = getPrismaClient();
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw unauthorized('Your session is no longer valid. Please sign in again.');
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}
