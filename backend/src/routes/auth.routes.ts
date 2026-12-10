import { Router } from 'express';
import * as auth from '../controllers/auth.controller';
import { requireOrg } from '../middleware/auth';
import { authLimiter } from '../middleware/rateLimit';
import { imageUpload } from '../middleware/upload';

export const authRouter = Router();

authRouter.post('/signup', authLimiter, imageUpload.single('logo'), auth.signup);
authRouter.post('/login', authLimiter, auth.login);
authRouter.post('/logout', auth.logout);
authRouter.get('/me', requireOrg, auth.me);
