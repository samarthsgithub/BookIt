import { prisma } from '../config/prisma';

/** Everything the organization dashboard needs, in one round trip of parallel queries. */
export async function getDashboard(orgId: string) {
  const now = new Date();
  const own = { organizationId: orgId };

  const [totalEvents, activeEvents, totalRegistrations, upcoming, past, recentRegistrations] = await Promise.all([
    prisma.event.count({ where: own }),
    prisma.event.count({ where: { ...own, status: 'PUBLISHED', endsAt: { gte: now }, isTakenDown: false } }),
    prisma.registration.count({ where: { event: own } }),
    prisma.event.findMany({
      where: { ...own, endsAt: { gte: now } },
      orderBy: { startsAt: 'asc' },
      take: 6,
      select: { id: true, name: true, slug: true, startsAt: true, status: true, registeredCount: true, maxCapacity: true, bannerUrl: true, isTakenDown: true, registrationsClosed: true },
    }),
    prisma.event.findMany({
      where: { ...own, endsAt: { lt: now } },
      orderBy: { startsAt: 'desc' },
      take: 6,
      select: { id: true, name: true, slug: true, startsAt: true, status: true, registeredCount: true, maxCapacity: true, bannerUrl: true, isTakenDown: true, registrationsClosed: true },
    }),
    prisma.registration.findMany({
      where: { event: own },
      orderBy: { createdAt: 'desc' },
      take: 8,
      select: {
        id: true,
        code: true,
        attendeeName: true,
        attendeeEmail: true,
        createdAt: true,
        event: { select: { id: true, name: true } },
        ticketCategory: { select: { name: true } },
      },
    }),
  ]);

  return { stats: { totalEvents, activeEvents, totalRegistrations }, upcoming, past, recentRegistrations };
}
