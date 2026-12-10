import { z } from 'zod';
import { EVENT_CATEGORIES, EVENT_MODES, SLUG_REGEX, emailSchema, phoneSchema } from './shared';

const isoDate = z.coerce.date({ invalid_type_error: 'Enter a valid date' });

/**
 * Optional columns: a missing key means "leave unchanged", while "" or null means "clear it".
 * That distinction is what lets the edit form remove a venue, banner, etc.
 */
const emptyToNull = (v: unknown) => (v === '' ? null : v);
const nullableText = (max: number) => z.preprocess(emptyToNull, z.string().trim().max(max).nullish());
const nullableUrl = z.preprocess(emptyToNull, z.string().trim().url('Enter a valid URL').max(2048).nullish());

export const ticketInputSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, 'Ticket name is required').max(80),
  description: z.string().trim().max(300).nullish().transform((v) => v || undefined),
  capacity: z.coerce.number().int().min(1, 'Capacity must be at least 1').max(100000),
  isActive: z.boolean().default(true),
});
export type TicketInput = z.infer<typeof ticketInputSchema>;

export const ticketsSchema = z
  .array(ticketInputSchema)
  .min(1, 'Add at least one ticket category')
  .max(20)
  .refine(
    (tickets) => new Set(tickets.map((t) => t.name.toLowerCase())).size === tickets.length,
    'Ticket category names must be unique',
  );

/** Fields shared by create and update. */
export const eventBaseSchema = z.object({
  name: z.string().trim().min(3, 'Event name must be at least 3 characters').max(150),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3)
    .max(80)
    .regex(SLUG_REGEX, 'Use lowercase letters, numbers and dashes only')
    .optional(),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(10000),
  category: z.enum(EVENT_CATEGORIES),
  startsAt: isoDate,
  endsAt: isoDate,
  mode: z.enum(EVENT_MODES),
  venueName: nullableText(200),
  venueAddress: nullableText(500),
  onlineUrl: nullableUrl,
  organizerName: z.string().trim().min(2, 'Organizer name is required').max(120),
  contactEmail: emailSchema,
  contactPhone: z.preprocess(emptyToNull, phoneSchema.nullish()),
  bannerUrl: nullableUrl,
  logoUrl: nullableUrl,
  galleryUrls: z.array(z.string().url()).max(12).optional(),
  promoVideoUrl: nullableUrl,
  maxCapacity: z.coerce.number().int().min(1, 'Capacity must be at least 1').max(100000),
  registrationOpensAt: isoDate,
  registrationClosesAt: isoDate,
});

export type EventCoreFields = Pick<
  z.infer<typeof eventBaseSchema>,
  'startsAt' | 'endsAt' | 'mode' | 'venueName' | 'onlineUrl' | 'registrationOpensAt' | 'registrationClosesAt'
>;

/**
 * Cross-field rules. Used directly on create, and on update after merging the patch
 * with the stored event (a partial patch alone cannot be checked).
 */
export function eventConsistencyIssues(e: EventCoreFields): { path: string; message: string }[] {
  const issues: { path: string; message: string }[] = [];
  if (e.endsAt <= e.startsAt) issues.push({ path: 'endsAt', message: 'End time must be after the start time' });
  if (e.registrationClosesAt <= e.registrationOpensAt) {
    issues.push({ path: 'registrationClosesAt', message: 'Registration must close after it opens' });
  }
  if (e.registrationClosesAt > e.endsAt) {
    issues.push({ path: 'registrationClosesAt', message: 'Registration must close before the event ends' });
  }
  if (e.mode !== 'ONLINE' && !e.venueName) {
    issues.push({ path: 'venueName', message: 'Venue is required for offline and hybrid events' });
  }
  if (e.mode !== 'OFFLINE' && !e.onlineUrl) {
    issues.push({ path: 'onlineUrl', message: 'Meeting link is required for online and hybrid events' });
  }
  return issues;
}

export const createEventSchema = eventBaseSchema
  .extend({ tickets: ticketsSchema })
  .superRefine((event, ctx) => {
    for (const issue of eventConsistencyIssues(event)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: [issue.path], message: issue.message });
    }
  });
export type CreateEventInput = z.infer<typeof createEventSchema>;

export const updateEventSchema = eventBaseSchema.partial();
export type UpdateEventInput = z.infer<typeof updateEventSchema>;

export const listRegistrationsQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  ticketCategoryId: z.string().uuid().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
export type ListRegistrationsQuery = z.infer<typeof listRegistrationsQuerySchema>;

export const exportRegistrationsQuerySchema = listRegistrationsQuerySchema.omit({ page: true, pageSize: true });

export const idParamSchema = z.object({ id: z.string().uuid('Invalid id') });
