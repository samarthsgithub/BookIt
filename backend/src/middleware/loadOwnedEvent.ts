import { NextFunction, Request, Response } from 'express';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';

/**
 * Tenant isolation. Runs after requireOrg on every /events/:id route.
 * The query matches BOTH the event id and the logged-in organization's id, so an event that
 * belongs to someone else looks exactly like one that doesn't exist (404, not 403):
 * other organizations' event ids can't even be confirmed.
 */
export async function loadOwnedEvent(req: Request, _res: Response, next: NextFunction) {
  const id = String(req.params.id ?? '');
  if (!/^[0-9a-f-]{36}$/i.test(id) || !req.org) throw AppError.notFound('Event not found');

  const event = await prisma.event.findFirst({ where: { id, organizationId: req.org.id } });
  if (!event) throw AppError.notFound('Event not found');

  req.event = event;
  next();
}
