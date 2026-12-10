import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';
import { getRegistrationState, ticketSeatsRemaining } from '../validation/shared';

const PAGE_SIZE = 24;

/** Published, visible events for the public directory: soonest-ending first, then newest-published. */
export async function listPublicEvents(page: number, category?: string) {
  const where = {
    status: 'PUBLISHED' as const,
    isTakenDown: false,
    organization: { isActive: true },
    endsAt: { gte: new Date() },
    ...(category ? { category: category as never } : {}),
  };
  const [events, total] = await Promise.all([
    prisma.event.findMany({
      where,
      orderBy: { startsAt: 'asc' },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        slug: true, name: true, category: true, startsAt: true, endsAt: true, timezone: true,
        mode: true, venueName: true, bannerUrl: true, logoUrl: true, maxCapacity: true, registeredCount: true,
        organization: { select: { name: true } },
      },
    }),
    prisma.event.count({ where }),
  ]);
  return {
    events: events.map((e) => ({ ...e, seatsRemaining: Math.max(0, e.maxCapacity - e.registeredCount) })),
    total,
    page,
    pageSize: PAGE_SIZE,
  };
}

/**
 * A public event is visible only if it is published (or cancelled, so attendees see the notice),
 * not taken down by the admin, and its organization is active. Anything else is a plain 404.
 */
export async function findVisibleEventBySlug(slug: string) {
  const event = await prisma.event.findFirst({
    where: {
      slug,
      status: { in: ['PUBLISHED', 'CANCELLED'] },
      isTakenDown: false,
      organization: { isActive: true },
    },
    include: { organization: { select: { name: true, logoUrl: true } } },
  });
  if (!event) throw AppError.notFound('Event not found');
  return event;
}

/** Everything the public landing page renders, without any private data. */
export async function getPublicEvent(slug: string) {
  const event = await findVisibleEventBySlug(slug);
  const [landingPage, formFields, tickets] = await Promise.all([
    prisma.landingPage.findUnique({
      where: { eventId: event.id },
      include: { sections: { where: { isVisible: true }, orderBy: { position: 'asc' } } },
    }),
    prisma.formField.findMany({
      where: { eventId: event.id },
      orderBy: { position: 'asc' },
      select: { id: true, key: true, label: true, type: true, required: true, placeholder: true, helpText: true, options: true, validation: true, isSystem: true },
    }),
    prisma.ticketCategory.findMany({ where: { eventId: event.id }, orderBy: { position: 'asc' } }),
  ]);

  const registrationState = getRegistrationState(event, tickets);
  const eventSeatsLeft = Math.max(0, event.maxCapacity - event.registeredCount);

  return {
    event: {
      id: event.id,
      slug: event.slug,
      name: event.name,
      description: event.description,
      category: event.category,
      startsAt: event.startsAt,
      endsAt: event.endsAt,
      timezone: event.timezone,
      mode: event.mode,
      venueName: event.venueName,
      venueAddress: event.venueAddress,
      // The meeting link is only sent to registered attendees, not shown publicly.
      organizerName: event.organizerName,
      contactEmail: event.contactEmail,
      contactPhone: event.contactPhone,
      bannerUrl: event.bannerUrl,
      logoUrl: event.logoUrl,
      galleryUrls: event.galleryUrls,
      promoVideoUrl: event.promoVideoUrl,
      status: event.status,
      registrationOpensAt: event.registrationOpensAt,
      registrationClosesAt: event.registrationClosesAt,
      organization: event.organization,
    },
    landingPage,
    formFields,
    tickets: tickets
      .filter((t) => t.isActive)
      .map((t) => ({
        id: t.id,
        name: t.name,
        description: t.description,
        capacity: t.capacity,
        seatsRemaining: ticketSeatsRemaining(t, eventSeatsLeft),
      })),
    registrationState,
  };
}
