import { z } from 'zod';
import { EVENT_CATEGORIES, EVENT_MODES, emailSchema, phoneSchema } from './validation';
import type { EventDetail } from './types';
import { fromLocalInput, toLocalInput } from './utils';

/**
 * Form model for creating / editing an event. Dates are split into date + time inputs
 * (as the brief asks) and are combined into ISO timestamps (IST) when sent to the API.
 * The API re-validates everything with its own schema.
 */
const optionalUrl = z.union([z.literal(''), z.string().trim().url('Enter a valid URL (https://…)')]);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a date');
const time = z.string().regex(/^\d{2}:\d{2}$/, 'Choose a time');

export const ticketFormSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1, 'Name is required').max(80),
  description: z.string().max(300).optional(),
  capacity: z.coerce.number({ invalid_type_error: 'Enter a number' }).int().min(1, 'At least 1').max(100000),
  isActive: z.boolean().default(true),
});

export const eventFormSchema = z
  .object({
    name: z.string().trim().min(3, 'Event name must be at least 3 characters').max(150),
    category: z.enum(EVENT_CATEGORIES, { errorMap: () => ({ message: 'Choose a category' }) }),
    description: z.string().trim().min(10, 'Description must be at least 10 characters').max(10000),
    startDate: date,
    startTime: time,
    endDate: date,
    endTime: time,
    mode: z.enum(EVENT_MODES),
    venueName: z.string().max(200).optional(),
    venueAddress: z.string().max(500).optional(),
    onlineUrl: optionalUrl.optional(),
    organizerName: z.string().trim().min(2, 'Organizer name is required').max(120),
    contactEmail: emailSchema,
    contactPhone: z.union([z.literal(''), phoneSchema]).optional(),
    bannerUrl: z.string().nullable().optional(),
    logoUrl: z.string().nullable().optional(),
    galleryUrls: z.array(z.string()).max(12),
    promoVideoUrl: optionalUrl.optional(),
    maxCapacity: z.coerce.number({ invalid_type_error: 'Enter a number' }).int().min(1, 'At least 1').max(100000),
    registrationOpensAt: z.string().min(1, 'Choose when registration opens'),
    registrationClosesAt: z.string().min(1, 'Choose when registration closes'),
    tickets: z.array(ticketFormSchema).min(1, 'Add at least one ticket category'),
  })
  .superRefine((v, ctx) => {
    const issue = (path: string, message: string) => ctx.addIssue({ code: 'custom', path: [path], message });
    const start = `${v.startDate}T${v.startTime}`;
    const end = `${v.endDate}T${v.endTime}`;
    if (end <= start) issue('endTime', 'End must be after the start');
    if (v.registrationClosesAt <= v.registrationOpensAt) issue('registrationClosesAt', 'Must be after registration opens');
    if (v.registrationClosesAt > end) issue('registrationClosesAt', 'Registration must close before the event ends');
    if (v.mode !== 'ONLINE' && !v.venueName?.trim()) issue('venueName', 'Venue is required for in-person events');
    if (v.mode !== 'OFFLINE' && !v.onlineUrl) issue('onlineUrl', 'Meeting link is required for online events');
    const names = v.tickets.map((t) => t.name.trim().toLowerCase());
    if (new Set(names).size !== names.length) issue('tickets', 'Ticket names must be unique');
  });

export type EventFormValues = z.input<typeof eventFormSchema>;
export type EventFormOutput = z.output<typeof eventFormSchema>;

export function emptyEventForm(org?: { name: string; email: string; phone: string }): EventFormValues {
  const nextWeek = new Date(Date.now() + 14 * 24 * 3600 * 1000);
  const day = toLocalInput(nextWeek).slice(0, 10);
  return {
    name: '',
    category: 'CONFERENCE',
    description: '',
    startDate: day,
    startTime: '10:00',
    endDate: day,
    endTime: '17:00',
    mode: 'OFFLINE',
    venueName: '',
    venueAddress: '',
    onlineUrl: '',
    organizerName: org?.name ?? '',
    contactEmail: org?.email ?? '',
    contactPhone: org?.phone ?? '',
    bannerUrl: null,
    logoUrl: null,
    galleryUrls: [],
    promoVideoUrl: '',
    maxCapacity: 100,
    registrationOpensAt: toLocalInput(new Date()),
    registrationClosesAt: `${day}T09:00`,
    tickets: [{ name: 'General', description: '', capacity: 100, isActive: true }],
  };
}

export function eventToForm(e: EventDetail): EventFormValues {
  const start = toLocalInput(e.startsAt);
  const end = toLocalInput(e.endsAt);
  return {
    name: e.name,
    category: e.category,
    description: e.description,
    startDate: start.slice(0, 10),
    startTime: start.slice(11, 16),
    endDate: end.slice(0, 10),
    endTime: end.slice(11, 16),
    mode: e.mode,
    venueName: e.venueName ?? '',
    venueAddress: e.venueAddress ?? '',
    onlineUrl: e.onlineUrl ?? '',
    organizerName: e.organizerName,
    contactEmail: e.contactEmail,
    contactPhone: e.contactPhone ?? '',
    bannerUrl: e.bannerUrl,
    logoUrl: e.logoUrl,
    galleryUrls: e.galleryUrls,
    promoVideoUrl: e.promoVideoUrl ?? '',
    maxCapacity: e.maxCapacity,
    registrationOpensAt: toLocalInput(e.registrationOpensAt),
    registrationClosesAt: toLocalInput(e.registrationClosesAt),
    tickets: e.ticketCategories.map((t) => ({ id: t.id, name: t.name, description: t.description ?? '', capacity: t.capacity, isActive: t.isActive })),
  };
}

/** Converts form values into the API payload. Empty strings mean "clear this field". */
export function formToPayload(v: EventFormOutput) {
  const online = v.mode !== 'OFFLINE';
  const offline = v.mode !== 'ONLINE';
  return {
    name: v.name,
    category: v.category,
    description: v.description,
    startsAt: fromLocalInput(`${v.startDate}T${v.startTime}`),
    endsAt: fromLocalInput(`${v.endDate}T${v.endTime}`),
    mode: v.mode,
    venueName: offline ? v.venueName ?? '' : '',
    venueAddress: offline ? v.venueAddress ?? '' : '',
    onlineUrl: online ? v.onlineUrl ?? '' : '',
    organizerName: v.organizerName,
    contactEmail: v.contactEmail,
    contactPhone: v.contactPhone ?? '',
    bannerUrl: v.bannerUrl ?? '',
    logoUrl: v.logoUrl ?? '',
    galleryUrls: v.galleryUrls,
    promoVideoUrl: v.promoVideoUrl ?? '',
    maxCapacity: v.maxCapacity,
    registrationOpensAt: fromLocalInput(v.registrationOpensAt),
    registrationClosesAt: fromLocalInput(v.registrationClosesAt),
  };
}

/** Which form fields belong to each wizard step (validated before moving on). */
export const WIZARD_STEPS = [
  { id: 'basics', title: 'Basics', fields: ['name', 'category', 'description'] },
  { id: 'when', title: 'Date & venue', fields: ['startDate', 'startTime', 'endDate', 'endTime', 'mode', 'venueName', 'venueAddress', 'onlineUrl'] },
  { id: 'organizer', title: 'Organizer', fields: ['organizerName', 'contactEmail', 'contactPhone'] },
  { id: 'media', title: 'Media', fields: ['bannerUrl', 'logoUrl', 'galleryUrls', 'promoVideoUrl'] },
  { id: 'tickets', title: 'Tickets', fields: ['tickets', 'maxCapacity', 'registrationOpensAt', 'registrationClosesAt'] },
  { id: 'review', title: 'Review', fields: [] },
] as const satisfies readonly { id: string; title: string; fields: readonly (keyof EventFormValues)[] }[];
