import { Router } from 'express';
import {
  registerUser,
  loginUser,
  logoutUser,
  getCurrentUser,
  requestPasswordReset,
} from '../controllers/authController.js';
import { requireAuth, requireDatabase } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validate.js';
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
} from '../validators/authValidators.js';

const router = Router();

router.post('/register', authLimiter, requireDatabase, validateBody(registerSchema), registerUser);
router.post('/login', authLimiter, requireDatabase, validateBody(loginSchema), loginUser);
router.post('/logout', requireAuth, logoutUser);
router.get('/me', requireAuth, getCurrentUser);
router.post('/forgot-password', authLimiter, validateBody(forgotPasswordSchema), requestPasswordReset);

export default router;
