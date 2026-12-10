import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { adminRouter } from './routes/admin.routes';
import { authRouter } from './routes/auth.routes';
import { orgRouter } from './routes/event.routes';
import { opsRouter } from './routes/ops.routes';
import { publicRouter } from './routes/public.routes';
import { LOCAL_UPLOAD_DIR } from './services/upload.service';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1); // behind Render / Vercel proxies: needed for secure cookies and rate limiting
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors({ origin: env.corsOrigins, credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.get('/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/uploads', express.static(LOCAL_UPLOAD_DIR, { maxAge: '7d', fallthrough: false }));

  // Express 5 forwards errors thrown in async handlers to the error handler automatically.
  const api = express.Router();
  api.use('/auth', authRouter);
  api.use('/public', publicRouter);
  api.use('/admin', adminRouter);
  api.use('/ops', opsRouter);
  api.use('/', orgRouter);
  app.use('/api/v1', api);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
