import { Event } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';
import { TicketInput } from '../validation/event.schema';

export function getTickets(eventId: string) {
  return prisma.ticketCategory.findMany({ where: { eventId }, orderBy: { position: 'asc' } });
}

/**
 * Replaces the event's ticket categories (and optionally its overall cap).
 * Rules that protect existing registrations:
 * - a capacity can't drop below the seats already taken;
 * - a category with registrations can't be deleted (deactivate it instead).
 */
export async function saveTickets(event: Event, tickets: TicketInput[], maxCapacity?: number) {
  const existing = await getTickets(event.id);
  const existingById = new Map(existing.map((t) => [t.id, t]));

  if (maxCapacity !== undefined && maxCapacity < event.registeredCount) {
    throw AppError.badRequest(`Event capacity cannot be lower than the ${event.registeredCount} registrations already made`);
  }

  for (const ticket of tickets) {
    const previous = ticket.id ? existingById.get(ticket.id) : undefined;
    if (ticket.id && !previous) throw AppError.badRequest('A ticket category in the request does not belong to this event');
    if (previous && ticket.capacity < previous.registeredCount) {
      throw AppError.badRequest(`"${ticket.name}" already has ${previous.registeredCount} registrations; capacity can't be lower`);
    }
  }

  const keepIds = new Set(tickets.map((t) => t.id).filter(Boolean));
  const removed = existing.filter((t) => !keepIds.has(t.id));
  const blocked = removed.find((t) => t.registeredCount > 0);
  if (blocked) {
    throw AppError.badRequest(`"${blocked.name}" has registrations and can't be deleted. Turn it off instead.`);
  }

  await prisma.$transaction(async (tx) => {
    if (removed.length) await tx.ticketCategory.deleteMany({ where: { id: { in: removed.map((t) => t.id) } } });
    // Temporary names avoid clashing with the (eventId, name) unique index while categories swap names.
    for (const t of existing.filter((t) => keepIds.has(t.id))) {
      await tx.ticketCategory.update({ where: { id: t.id }, data: { name: `__tmp_${t.id}` } });
    }
    for (const [position, t] of tickets.entries()) {
      const data = { name: t.name, description: t.description ?? null, capacity: t.capacity, isActive: t.isActive, position };
      if (t.id) await tx.ticketCategory.update({ where: { id: t.id }, data });
      else await tx.ticketCategory.create({ data: { ...data, eventId: event.id } });
    }
    if (maxCapacity !== undefined) await tx.event.update({ where: { id: event.id }, data: { maxCapacity } });
  });

  return getTickets(event.id);
}
