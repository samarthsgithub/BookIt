import { Request, Response } from 'express';
import { getPublicEvent, listPublicEvents } from '../services/public.service';
import * as registrationService from '../services/registration.service';

export async function listEvents(req: Request, res: Response) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const category = typeof req.query.category === 'string' ? req.query.category : undefined;
  res.json(await listPublicEvents(page, category));
}

export async function getEvent(req: Request, res: Response) {
  res.json(await getPublicEvent(String(req.params.slug)));
}

export async function register(req: Request, res: Response) {
  res.status(201).json(await registrationService.register(String(req.params.slug), req.body));
}

export async function getRegistration(req: Request, res: Response) {
  res.json({ registration: await registrationService.getRegistrationByCode(String(req.params.code)) });
}

export async function ticketPdf(req: Request, res: Response) {
  const code = String(req.params.code).toUpperCase();
  const pdf = await registrationService.getTicketPdf(code);
  res
    .setHeader('Content-Type', 'application/pdf')
    .setHeader('Content-Disposition', `attachment; filename="ticket-${code}.pdf"`)
    .send(pdf);
}
