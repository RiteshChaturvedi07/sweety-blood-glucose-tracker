import { Router } from 'express';
import {
  loginController,
  logoutController,
  meController,
  registerController,
  sessionController,
} from '../controllers/auth.controller.ts';
import { requireAuth } from '../middleware/auth.middleware.ts';
import { authRateLimiter } from '../middleware/rateLimit.middleware.ts';

const authRouter = Router();

authRouter.post('/register', authRateLimiter, registerController);
authRouter.post('/login', authRateLimiter, loginController);
authRouter.post('/logout', logoutController);
authRouter.get('/session', sessionController);
authRouter.get('/me', requireAuth, meController);

export { authRouter };
