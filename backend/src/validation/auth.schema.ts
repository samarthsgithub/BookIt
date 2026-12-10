import { z } from 'zod';
import { emailSchema, passwordSchema, phoneSchema } from './shared';

export const signupSchema = z.object({
  name: z.string().trim().min(2, 'Organization name must be at least 2 characters').max(120),
  email: emailSchema,
  phone: phoneSchema,
  password: passwordSchema,
  description: z.string().trim().max(2000).optional().transform((v) => v || undefined),
});
export type SignupInput = z.infer<typeof signupSchema>;

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required').max(72),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  phone: phoneSchema.optional(),
  description: z.string().trim().max(2000).optional(),
  logoUrl: z.string().url().nullable().optional(),
});
