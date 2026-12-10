import { z } from 'zod';

/** Outer envelope of a public registration; `answers` is validated against the event's own form. */
export const registerSchema = z.object({
  ticketCategoryId: z.string().uuid('Choose a ticket category'),
  answers: z.record(z.unknown()),
});
export type RegisterInput = z.infer<typeof registerSchema>;
