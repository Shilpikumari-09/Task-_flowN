import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import * as controller from '../controllers/auth.js';
import { authenticate } from '../middleware/auth.js';
import { loginBody, profileBody, registerBody, validate } from '../middleware/validate.js';

export const authRoutes = Router();
const attempts = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many attempts. Try again in 15 minutes.' },
});
authRoutes.get('/config', controller.config);
authRoutes.get('/me', authenticate, controller.me);
authRoutes.post('/register', attempts, validate(registerBody), controller.register);
authRoutes.post('/login', attempts, validate(loginBody), controller.login);
authRoutes.post('/demo', attempts, controller.demo);
authRoutes.post('/logout', controller.logout);
authRoutes.patch('/profile', authenticate, validate(profileBody), controller.updateProfile);
