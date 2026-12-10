import crypto from 'crypto';
import { Router, type RequestHandler } from 'express';
import { env } from '../config/env';
import { authLimiter } from '../middleware/rateLimit';
import { runSeed } from '../services/seed.service';
import { sendMail } from '../services/mail.service';
import { AppError } from '../utils/AppError';

export const opsRouter = Router();

/** Constant-time string compare so a mismatched token can't be brute-forced via response timing. */
function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Every /ops route is inert unless SEED_TOKEN is configured (plain 404 by default, so merging
 * these routes introduces no risk), and requires the header to match it exactly otherwise.
 */
const requireSeedToken: RequestHandler = (req, _res, next) => {
  const token = env.SEED_TOKEN;
  const provided = req.header('x-seed-token') ?? '';
  if (!token || !safeEqual(provided, token)) throw AppError.notFound('Route not found');
  next();
};

/**
 * One-off endpoint to (re)seed demo data, for hosts with no shell access (e.g. Render's free tier).
 * Only ever touches the two demo organizations (matched by email) -- see seed.service.ts.
 */
// Express 5 forwards a thrown error from an async handler to the error middleware automatically.
opsRouter.post('/seed', authLimiter, requireSeedToken, async (_req, res) => {
  const result = await runSeed();
  res.json({ ok: true, summary: result.summary });
});

/**
 * Diagnostic: sends a real test email through the configured SMTP transport and reports the
 * outcome in the response, so a delivery failure can be debugged without shell/log access.
 */
opsRouter.post('/test-email', authLimiter, requireSeedToken, async (req, res) => {
  const to = typeof req.body?.to === 'string' ? req.body.to : undefined;
  if (!to) throw AppError.badRequest('Body must include { "to": "<email>" }');

  const config = {
    mailEnabled: env.mailEnabled,
    resendKeySet: Boolean(env.RESEND_API_KEY),
    smtpHost: env.SMTP_HOST ?? null,
    smtpPort: env.SMTP_PORT,
    smtpUserSet: Boolean(env.SMTP_USER),
    smtpPassSet: Boolean(env.SMTP_PASS),
    mailFrom: env.MAIL_FROM,
  };
  try {
    await sendMail({ to, subject: 'EventHub test email', html: '<p>This is a test email from the /ops/test-email endpoint.</p>', text: 'This is a test email.' });
    res.json({ ok: true, config });
  } catch (err) {
    res.status(502).json({ ok: false, config, error: err instanceof Error ? err.message : String(err) });
  }
});
