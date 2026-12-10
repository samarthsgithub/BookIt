import crypto from 'crypto';
import { Router } from 'express';
import { env } from '../config/env';
import { authLimiter } from '../middleware/rateLimit';
import { runSeed } from '../services/seed.service';
import { AppError } from '../utils/AppError';

export const opsRouter = Router();

/** Constant-time string compare so a mismatched token can't be brute-forced via response timing. */
function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

/**
 * One-off endpoint to (re)seed demo data, for hosts with no shell access (e.g. Render's free tier).
 * Inert unless SEED_TOKEN is configured: without it, every request gets a plain 404, so merging
 * this route introduces no risk by default. With it set, the header must match exactly.
 * Only ever touches the two demo organizations (matched by email) -- see seed.service.ts.
 */
// Express 5 forwards a thrown error from an async handler to the error middleware automatically.
opsRouter.post('/seed', authLimiter, async (req, res) => {
  const token = env.SEED_TOKEN;
  const provided = req.header('x-seed-token') ?? '';
  if (!token || !safeEqual(provided, token)) throw AppError.notFound('Route not found');

  const result = await runSeed();
  res.json({ ok: true, summary: result.summary });
});
