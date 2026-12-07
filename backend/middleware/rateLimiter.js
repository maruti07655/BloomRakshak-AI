import rateLimit from 'express-rate-limit';
import { MESSAGE_CODES } from '../utilities/messageCodes.js';

const makeLimiter = (windowMs, max, code = MESSAGE_CODES.SERVICE_RATE_LIMITED) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      res.status(429).json({
        success: false,
        code,
        message: 'Too many requests. Please wait a moment and try again.',
      });
    },
  });

export const generalApiLimiter = makeLimiter(15 * 60 * 1000, 300);
export const authLimiter = makeLimiter(15 * 60 * 1000, 30);
export const aiLimiter = makeLimiter(5 * 60 * 1000, 30);
