import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

export function createRateLimiter({
  windowMs = env.rateLimitWindowMs,
  max,
  keyGenerator,
  message = 'Too many requests, please try again later.',
}) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    keyGenerator: keyGenerator || ((req) => req.user?.id || req.ip),
    handler(_req, res) {
      res.status(429).json({
        success: false,
        message,
        code: 'RATE_LIMIT_EXCEEDED',
      });
    },
  });
}

export const authRateLimiter = createRateLimiter({
  max: env.rateLimitAuthMax,
  keyGenerator: (req) => req.ip,
  message: 'Too many authentication attempts. Please wait a minute before trying again.',
});

export const holdRateLimiter = createRateLimiter({
  max: env.rateLimitHoldMax,
  message: 'Too many seat hold requests. Please slow down.',
});

export const checkoutRateLimiter = createRateLimiter({
  max: env.rateLimitCheckoutMax,
  message: 'Too many checkout requests. Please slow down.',
});

export const generalRateLimiter = createRateLimiter({
  max: env.rateLimitGeneralMax,
});
