import { Router } from 'express';

import { env } from '../../config/env.js';
import { safeEqual } from '../../lib/crypto.js';
import { notFound } from '../../lib/http-error.js';
import { runCleanup } from './cleanup.service.js';

export const maintenanceRouter = Router();

/** Called daily by Vercel Cron, which sends "Authorization: Bearer <CRON_SECRET>". */
maintenanceRouter.get('/internal/cleanup', async (request, response) => {
  const expected = env.CRON_SECRET ? `Bearer ${env.CRON_SECRET}` : null;
  const received = request.header('authorization') ?? '';
  if (!expected || !safeEqual(received, expected)) throw notFound();
  response.json(await runCleanup());
});
