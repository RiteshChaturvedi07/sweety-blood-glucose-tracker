import type { NextFunction, Request, Response } from 'express';
import { getEnvConfig } from '../utils/env.ts';
import { AppError } from '../utils/errors.ts';
import { AUTH_COOKIE_NAME } from './auth.middleware.ts';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function getAllowedOrigins(req: Request): Set<string> {
  const config = getEnvConfig();
  const allowed = new Set<string>(config.clientOrigins);

  if (config.appOrigin) {
    allowed.add(config.appOrigin);
  }

  const forwardedHost = req.get('x-forwarded-host')?.split(',')[0]?.trim();
  const forwardedPort = req.get('x-forwarded-port')?.split(',')[0]?.trim();
  const directHost = req.get('host')?.trim();

  for (const candidateHost of [forwardedHost, directHost]) {
    if (!candidateHost) continue;
    allowed.add(`http://${candidateHost}`);
    allowed.add(`https://${candidateHost}`);
  }

  if (forwardedHost && forwardedPort && !forwardedHost.includes(':')) {
    allowed.add(`http://${forwardedHost}:${forwardedPort}`);
    allowed.add(`https://${forwardedHost}:${forwardedPort}`);
  }

  // Container nginx listens on :8080 and forwards `X-Forwarded-Host: $host` (port stripped) to :3000.
  if (config.nodeEnv !== 'production' && forwardedHost === 'localhost') {
    allowed.add('http://localhost:8080');
  }

  return allowed;
}

/**
 * Mitigates CSRF on cookie-authenticated state-changing requests by:
 * 1. Verifying the Origin header (when present) matches same-origin or configured CLIENT_ORIGIN.
 * 2. Requiring the custom X-Requested-With header for browser requests carrying auth cookies.
 */
export function csrfProtection(req: Request, _res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method.toUpperCase())) {
    next();
    return;
  }

  const config = getEnvConfig();
  const origin = req.get('origin');
  if (origin) {
    const allowedOrigins = getAllowedOrigins(req);
    if (!allowedOrigins.has(origin)) {
      next(new AppError(403, 'CSRF_FORBIDDEN', 'Cross-site request blocked.'));
      return;
    }
  }

  const hasAuthCookie = Boolean(req.cookies?.[AUTH_COOKIE_NAME]);
  if (hasAuthCookie && config.nodeEnv !== 'test') {
    const requestedWith = req.get('x-requested-with');
    if (requestedWith !== 'SweetyClient') {
      next(new AppError(403, 'CSRF_FORBIDDEN', 'Missing required security header.'));
      return;
    }
  }

  next();
}
