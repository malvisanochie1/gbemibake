import cors from 'cors';
import express from 'express';
import helmet from 'helmet';

import { adminRouter } from './features/admin/admin.routes.js';
import { catalogRouter } from './features/catalog/catalog.routes.js';
import { healthRouter } from './features/health/health.routes.js';
import { maintenanceRouter } from './features/maintenance/cleanup.routes.js';
import { ordersRouter } from './features/orders/orders.routes.js';
import { voiceCallRouter } from './features/voice-call/voice-call.routes.js';
import { voiceNotesRouter } from './features/voice-notes/voice-notes.routes.js';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';
import { isTrustedOrigin } from './middleware/same-origin.js';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } },
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      strictTransportSecurity: { maxAge: 63_072_000, includeSubDomains: true, preload: true },
    }),
  );

  // Public routes are called straight from the website; the admin area goes
  // through the website's own domain, so it never needs CORS.
  app.use(
    '/api',
    cors({
      origin: (origin, callback) => callback(null, isTrustedOrigin(origin)),
      methods: ['GET', 'POST'],
      allowedHeaders: ['Content-Type', 'X-Duration-Seconds'],
      maxAge: 600,
    }),
  );

  app.get('/', (_request, response) => {
    response.json({ name: 'GbemiBakes API', status: 'ok' });
  });

  app.use('/api', healthRouter);
  app.use('/api', catalogRouter);
  app.use('/api', ordersRouter);
  app.use('/api', voiceNotesRouter);
  app.use('/api', voiceCallRouter);
  app.use('/api', maintenanceRouter);
  app.use('/api/admin', adminRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
