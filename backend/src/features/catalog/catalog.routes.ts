import { Router } from 'express';

import { rateLimit } from '../../middleware/rate-limit.js';
import { showCatalog } from './catalog.controller.js';

export const catalogRouter = Router();

catalogRouter.get(
  '/catalog',
  rateLimit({ name: 'catalog', limit: 120, windowSeconds: 60 }),
  showCatalog,
);
