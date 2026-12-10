import { Event, Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';
import { toSlug } from '../utils/slug';
import { CreateEventInput, UpdateEventInput, eventConsistencyIssues } from '../validation/event.schema';
import { getRegistrationState } from '../validation/shared';
import { defaultFormFields, defaultLandingPage } from './defaults';

/** Finds a free slug: "techfest-2027", then "techfest-2027-2", "techfest-2027-3", ... */
async function uniqueSlug(base: string, excludeEventId?: string): Promise<string> {
  const root = toSlug(base);
  const taken = await prisma.event.findMany({
    where: { slug: { startsWith: root }, ...(excludeEventId ? { id: { not: excludeEventId } } : {}) },
    select: { slug: true },
  });
  const used = new Set(taken.map((e) => e.slug));
  if (!used.has(root)) return root;
  let n = 2;
  while (used.has(`${root}-${n}`)) n++;
  return `${root}-${n}`;
}

function throwConsistency(issues: { path: string; message: string }[]) {
  if (issues.length) {
    throw new ZodError(issues.map((i) => ({ code: 'custom' as const, path: [i.path], message: i.message })));
  }
}

const eventListSelect = {
  id: true,
  slug: true,
  name: true,
  category: true,
  startsAt: true,
  endsAt: true,
  mode: true,
  venueName: true,
  bannerUrl: true,
  status: true,
  registrationsClosed: true,
  isTakenDown: true,
  maxCapacity: true,
  registeredCount: true,
  createdAt: true,
} satisfies Prisma.EventSelect;

export async function listEvents(orgId: string) {
  return prisma.event.findMany({
    where: { organizationId: orgId },
    select: eventListSelect,
    orderBy: { startsAt: 'desc' },
  });
}

/** Creates the event with a ready-made landing page, form and the chosen tickets in one transaction. */
export async function createEvent(orgId: string, input: CreateEventInput) {
  const { tickets, slug: requestedSlug, ...data } = input;
  if (requestedSlug && (await prisma.event.findUnique({ where: { slug: requestedSlug } }))) {
    throw AppError.conflict('This public URL is already taken. Choose another one.', 'SLUG_TAKEN');
  }
  const slug = requestedSlug ?? (await uniqueSlug(data.name));
  const landing = defaultLandingPage(data);

  return prisma.$transaction(async (tx) => {
    const event = await tx.event.create({ data: { ...data, slug, organizationId: orgId } });
    await tx.landingPage.create({
      data: {
        eventId: event.id,
        template: landing.template,
        theme: landing.theme,
        heroHeading: landing.heroHeading,
        heroSubheading: landing.heroSubheading,
        highlights: landing.highlights,
        sections: { create: landing.sections },
      },
    });
    await tx.formField.createMany({ data: defaultFormFields(event.id) });
    await tx.ticketCategory.createMany({
      data: tickets.map((t, position) => ({
        eventId: event.id,
        name: t.name,
        description: t.description,
        capacity: t.capacity,
        isActive: t.isActive,
        position,
      })),
    });
    return event;
  });
}

export async function getEventDetail(event: Event) {
  const tickets = await prisma.ticketCategory.findMany({
    where: { eventId: event.id },
    orderBy: { position: 'asc' },
  });
  return { ...event, ticketCategories: tickets, registrationState: getRegistrationState(event, tickets) };
}

export async function updateEvent(event: Event, patch: UpdateEventInput) {
  const merged = { ...event, ...patch };
  throwConsistency(eventConsistencyIssues(merged));

  if (patch.maxCapacity !== undefined && patch.maxCapacity < event.registeredCount) {
    throw AppError.badRequest(`Capacity cannot be lower than the ${event.registeredCount} registrations already made`);
  }
  if (patch.slug && patch.slug !== event.slug) {
    const clash = await prisma.event.findFirst({ where: { slug: patch.slug, id: { not: event.id } } });
    if (clash) throw AppError.conflict('This public URL is already taken. Choose another one.', 'SLUG_TAKEN');
  }
  return prisma.event.update({ where: { id: event.id }, data: patch });
}

export type EventAction = 'publish' | 'unpublish' | 'close-registrations' | 'reopen-registrations' | 'cancel';

export async function applyEventAction(event: Event, action: EventAction) {
  if (event.status === 'CANCELLED' && action !== 'unpublish') {
    throw AppError.badRequest('This event has been cancelled and can no longer be changed');
  }
  if (event.isTakenDown && action === 'publish') {
    throw AppError.forbidden('This event was taken down by the platform admin and cannot be published');
  }

  const data: Prisma.EventUpdateInput = (() => {
    switch (action) {
      case 'publish':
        return { status: 'PUBLISHED' };
      case 'unpublish':
        return { status: 'DRAFT' };
      case 'close-registrations':
        return { registrationsClosed: true };
      case 'reopen-registrations':
        return { registrationsClosed: false };
      case 'cancel':
        return { status: 'CANCELLED', registrationsClosed: true };
    }
  })();

  return prisma.event.update({ where: { id: event.id }, data });
}

export async function deleteEvent(event: Event) {
  // Cascades remove the landing page, form fields, ticket categories and registrations.
  await prisma.event.delete({ where: { id: event.id } });
}
