import { Router } from 'express';

import { rateLimit } from '../../middleware/rate-limit.js';
import { requireTrustedOrigin } from '../../middleware/same-origin.js';
import { startVoiceCallSession } from './voice-call.service.js';

export const voiceCallRouter = Router();

voiceCallRouter.post(
  '/voice-call/session',
  requireTrustedOrigin,
  rateLimit({ name: 'voice-call', limit: 4, windowSeconds: 3600 }),
  async (_request, response) => {
    response.setHeader('Cache-Control', 'no-store');
    response.status(201).json(await startVoiceCallSession());
  },
);
