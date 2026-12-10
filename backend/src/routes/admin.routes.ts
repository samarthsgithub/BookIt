import { Router } from 'express';
import * as admin from '../controllers/admin.controller';
import { requireAdmin } from '../middleware/auth';
import { authLimiter } from '../middleware/rateLimit';

export const adminRouter = Router();

adminRouter.post('/login', authLimiter, admin.login);

adminRouter.use(requireAdmin);
adminRouter.get('/me', admin.me);
adminRouter.get('/stats', admin.stats);
adminRouter.get('/organizations', admin.organizations);
adminRouter.patch('/organizations/:id', admin.updateOrganization);
adminRouter.get('/events', admin.events);
adminRouter.patch('/events/:id/takedown', admin.takedown);
