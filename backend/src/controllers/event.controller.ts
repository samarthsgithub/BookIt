import { Request, Response } from 'express';
import { getDashboard } from '../services/dashboard.service';
import * as eventService from '../services/event.service';
import * as formService from '../services/form.service';
import * as landingService from '../services/landing.service';
import * as registrationService from '../services/registration.service';
import * as ticketService from '../services/ticket.service';
import { uploadImage } from '../services/upload.service';
import { AppError } from '../utils/AppError';
import { parseQuery } from '../middleware/validate';
import { exportRegistrationsQuerySchema, listRegistrationsQuerySchema } from '../validation/event.schema';

// req.org is guaranteed by requireOrg; req.event by loadOwnedEvent (already ownership-checked).

export async function dashboard(req: Request, res: Response) {
  res.json(await getDashboard(req.org!.id));
}

export async function list(req: Request, res: Response) {
  res.json({ events: await eventService.listEvents(req.org!.id) });
}

export async function create(req: Request, res: Response) {
  res.status(201).json({ event: await eventService.createEvent(req.org!.id, req.body) });
}

export async function get(req: Request, res: Response) {
  res.json({ event: await eventService.getEventDetail(req.event!) });
}

export async function update(req: Request, res: Response) {
  res.json({ event: await eventService.updateEvent(req.event!, req.body) });
}

export async function remove(req: Request, res: Response) {
  await eventService.deleteEvent(req.event!);
  res.status(204).end();
}

export const action = (name: eventService.EventAction) => async (req: Request, res: Response) => {
  res.json({ event: await eventService.applyEventAction(req.event!, name) });
};

export async function stats(req: Request, res: Response) {
  res.json(await registrationService.getEventStats(req.event!.id));
}

export async function getLanding(req: Request, res: Response) {
  res.json({ landingPage: await landingService.getLandingPage(req.event!.id) });
}

export async function saveLanding(req: Request, res: Response) {
  res.json({ landingPage: await landingService.saveLandingPage(req.event!.id, req.body) });
}

export async function getForm(req: Request, res: Response) {
  res.json({ fields: await formService.getFormFields(req.event!.id) });
}

export async function saveForm(req: Request, res: Response) {
  res.json({ fields: await formService.saveFormFields(req.event!.id, req.body.fields) });
}

export async function getTickets(req: Request, res: Response) {
  res.json({ tickets: await ticketService.getTickets(req.event!.id), maxCapacity: req.event!.maxCapacity });
}

export async function saveTickets(req: Request, res: Response) {
  const tickets = await ticketService.saveTickets(req.event!, req.body.tickets, req.body.maxCapacity);
  res.json({ tickets });
}

export async function listRegistrations(req: Request, res: Response) {
  res.json(await registrationService.listRegistrations(req.event!.id, parseQuery(listRegistrationsQuerySchema, req)));
}

export async function getRegistration(req: Request, res: Response) {
  res.json({ registration: await registrationService.getRegistrationDetail(req.event!.id, String(req.params.registrationId)) });
}

export async function exportRegistrations(req: Request, res: Response) {
  const csv = await registrationService.exportRegistrationsCsv(req.event!.id, parseQuery(exportRegistrationsQuerySchema, req));
  res
    .setHeader('Content-Type', 'text/csv; charset=utf-8')
    .setHeader('Content-Disposition', `attachment; filename="${req.event!.slug}-participants.csv"`)
    .send(csv);
}

export async function uploadImageHandler(req: Request, res: Response) {
  if (!req.file) throw AppError.badRequest('Choose an image to upload');
  res.status(201).json({ url: await uploadImage(req.file, 'events') });
}
