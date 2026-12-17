import { rateLimit } from 'express-rate-limit';
import { getEnvConfig } from '../utils/env.ts';

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => getEnvConfig().nodeEnv === 'test',
  message: {
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many authentication attempts. Please wait a few minutes and try again.',
    },
  },
});
