import type { RequestHandler } from 'express';

import { getCatalog } from './catalog.service.js';

export const showCatalog: RequestHandler = async (_request, response) => {
  response.setHeader('Cache-Control', 'no-store');
  response.json(await getCatalog());
};
