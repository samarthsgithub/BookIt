import { Router } from 'express';
import * as pub from '../controllers/public.controller';
import { registerLimiter } from '../middleware/rateLimit';
import { validateBody } from '../middleware/validate';
import { registerSchema } from '../validation/registration.schema';

/** No login needed: the public event page, registration and tickets. */
export const publicRouter = Router();

publicRouter.get('/events', pub.listEvents);
publicRouter.get('/events/:slug', pub.getEvent);
publicRouter.post('/events/:slug/register', registerLimiter, validateBody(registerSchema), pub.register);
publicRouter.get('/registrations/:code', pub.getRegistration);
publicRouter.get('/registrations/:code/ticket.pdf', pub.ticketPdf);
