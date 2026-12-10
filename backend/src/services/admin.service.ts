import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';

export async function getPlatformStats() {
  const [organizations, activeOrganizations, events, publishedEvents, registrations] = await Promise.all([
    prisma.organization.count(),
    prisma.organization.count({ where: { isActive: true } }),
    prisma.event.count(),
    prisma.event.count({ where: { status: 'PUBLISHED', isTakenDown: false } }),
    prisma.registration.count(),
  ]);
  return { organizations, activeOrganizations, events, publishedEvents, registrations };
}

export function listOrganizations() {
  return prisma.organization.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true, name: true, email: true, phone: true, logoUrl: true, isActive: true, createdAt: true,
      _count: { select: { events: true } },
    },
  });
}

export async function setOrganizationActive(id: string, isActive: boolean) {
  const org = await prisma.organization.findUnique({ where: { id }, select: { id: true } });
  if (!org) throw AppError.notFound('Organization not found');
  return prisma.organization.update({ where: { id }, data: { isActive }, select: { id: true, isActive: true } });
}

export function listAllEvents() {
  return prisma.event.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true, name: true, slug: true, status: true, startsAt: true, registeredCount: true, maxCapacity: true,
      isTakenDown: true, takedownReason: true, organization: { select: { id: true, name: true } },
    },
  });
}

export async function setEventTakedown(id: string, takenDown: boolean, reason?: string) {
  const event = await prisma.event.findUnique({ where: { id }, select: { id: true } });
  if (!event) throw AppError.notFound('Event not found');
  return prisma.event.update({
    where: { id },
    data: takenDown
      ? { isTakenDown: true, takedownReason: reason ?? 'Removed by platform admin', status: 'DRAFT' }
      : { isTakenDown: false, takedownReason: null },
    select: { id: true, isTakenDown: true, takedownReason: true, status: true },
  });
}
