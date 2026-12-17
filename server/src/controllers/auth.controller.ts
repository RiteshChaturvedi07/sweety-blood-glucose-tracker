import type { NextFunction, Request, Response } from 'express';
import { AUTH_COOKIE_NAME } from '../middleware/auth.middleware.ts';
import {
  clearAuthCookie,
  getSessionUserFromToken,
  loginUser,
  registerUser,
  setAuthCookie,
} from '../services/auth.service.ts';
import { unauthorized } from '../utils/errors.ts';
import { loginSchema, registerSchema } from '../validators/auth.validator.ts';

export async function registerController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const input = registerSchema.parse(req.body);
    const { user, token } = await registerUser(input);
    setAuthCookie(res, token, req);
    res.status(201).json({ user });
  } catch (error) {
    next(error);
  }
}

export async function loginController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const input = loginSchema.parse(req.body);
    const { user, token } = await loginUser(input);
    setAuthCookie(res, token, req);
    res.status(200).json({ user });
  } catch (error) {
    next(error);
  }
}

export function logoutController(req: Request, res: Response): void {
  clearAuthCookie(res, req);
  res.status(200).json({ message: 'Signed out successfully.' });
}

export function meController(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    next(unauthorized());
    return;
  }
  res.status(200).json({
    user: {
      id: req.user.id,
      name: req.user.name,
      email: req.user.email,
      createdAt: req.user.createdAt.toISOString(),
    },
  });
}

export async function sessionController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    res.set('Cache-Control', 'no-store');
    const rawToken = req.cookies?.[AUTH_COOKIE_NAME];
    const token = typeof rawToken === 'string' ? rawToken : undefined;
    if (!token) {
      res.status(200).json({ authenticated: false, user: null });
      return;
    }

    const user = await getSessionUserFromToken(token);
    if (!user) {
      clearAuthCookie(res, req);
      res.status(200).json({ authenticated: false, user: null });
      return;
    }

    res.status(200).json({ authenticated: true, user });
  } catch (error) {
    next(error);
  }
}
