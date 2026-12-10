import { Router } from 'express';
import { z } from 'zod';
import * as events from '../controllers/event.controller';
import { requireOrg } from '../middleware/auth';
import { loadOwnedEvent } from '../middleware/loadOwnedEvent';
import { imageUpload } from '../middleware/upload';
import { validateBody } from '../middleware/validate';
import { createEventSchema, ticketsSchema, updateEventSchema } from '../validation/event.schema';
import { formFieldsSchema } from '../validation/form.schema';
import { landingPageSchema } from '../validation/shared';

/** Everything here needs a logged-in organization. */
export const orgRouter = Router();
orgRouter.use(requireOrg);

orgRouter.get('/org/dashboard', events.dashboard);
orgRouter.post('/uploads/image', imageUpload.single('file'), events.uploadImageHandler);

orgRouter.get('/events', events.list);
orgRouter.post('/events', validateBody(createEventSchema), events.create);

/** Every /events/:id/* route first proves that the event belongs to the logged-in organization. */
const eventRouter = Router({ mergeParams: true });
orgRouter.use('/events/:id', loadOwnedEvent, eventRouter);

eventRouter.get('/', events.get);
eventRouter.patch('/', validateBody(updateEventSchema), events.update);
eventRouter.delete('/', events.remove);

eventRouter.post('/publish', events.action('publish'));
eventRouter.post('/unpublish', events.action('unpublish'));
eventRouter.post('/close-registrations', events.action('close-registrations'));
eventRouter.post('/reopen-registrations', events.action('reopen-registrations'));
eventRouter.post('/cancel', events.action('cancel'));

eventRouter.get('/stats', events.stats);

eventRouter.get('/landing', events.getLanding);
eventRouter.put('/landing', validateBody(landingPageSchema), events.saveLanding);

eventRouter.get('/form', events.getForm);
eventRouter.put('/form', validateBody(formFieldsSchema), events.saveForm);

eventRouter.get('/tickets', events.getTickets);
eventRouter.put(
  '/tickets',
  validateBody(z.object({ tickets: ticketsSchema, maxCapacity: z.coerce.number().int().min(1).max(100000).optional() })),
  events.saveTickets,
);

eventRouter.get('/registrations', events.listRegistrations);
eventRouter.get('/registrations/export.csv', events.exportRegistrations);
eventRouter.get('/registrations/:registrationId', events.getRegistration);
