/**
 * SHARED FILE: an identical copy lives in frontend/src/lib/validation/.
 * Source of truth: backend/src/validation/shared/.
 */
import { z } from 'zod';

/** 10–15 digits, optional leading "+". Spaces and dashes are allowed and ignored. */
export const PHONE_REGEX = /^\+?\d{10,15}$/;
export const normalizePhone = (value: string) => value.replace(/[\s()-]/g, '');

export const phoneSchema = z
  .string()
  .trim()
  .transform(normalizePhone)
  .refine((v) => PHONE_REGEX.test(v), 'Enter a valid phone number (10–15 digits)');

export const emailSchema = z.string().trim().toLowerCase().email('Enter a valid email address').max(254);

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be at most 72 characters')
  .regex(/[A-Za-z]/, 'Password must contain a letter')
  .regex(/\d/, 'Password must contain a number');

export const hexColorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a hex color like #4f46e5');

/** http(s) URL, or empty string which is converted to undefined. */
export const optionalUrl = z
  .union([z.literal(''), z.string().trim().url('Enter a valid URL').max(2048)])
  .optional()
  .transform((v) => (v ? v : undefined));

export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
