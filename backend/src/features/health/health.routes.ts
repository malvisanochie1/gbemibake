import { sql } from 'drizzle-orm';
import { Router } from 'express';

import { db } from '../../db/client.js';

export const healthRouter = Router();

healthRouter.get('/health', async (_request, response) => {
  const isDatabaseUp = await db
    .execute(sql`select 1`)
    .then(() => true)
    .catch(() => false);
  response.status(isDatabaseUp ? 200 : 503).json({ status: isDatabaseUp ? 'ok' : 'degraded' });
});
