import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env';

const common = { standardHeaders: 'draft-7' as const, legacyHeaders: false, skip: () => env.isTest };

/** Slows down password guessing. */
export const authLimiter = rateLimit({
  ...common,
  windowMs: 15 * 60 * 1000,
  limit: 20,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many attempts. Try again in a few minutes.' } },
});

/** Stops a single client from flooding public registrations. */
export const registerLimiter = rateLimit({
  ...common,
  windowMs: 10 * 60 * 1000,
  limit: 30,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many registrations from this device. Try again later.' } },
});
