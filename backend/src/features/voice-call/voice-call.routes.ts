import { Router } from 'express';

import { rateLimitKey } from '../../middleware/rate-limit.js';
import { requireTrustedOrigin } from '../../middleware/same-origin.js';
import { startVoiceCallSession } from './voice-call.service.js';

export const voiceCallRouter = Router();

voiceCallRouter.post('/voice-call/session', requireTrustedOrigin, async (request, response) => {
  response.setHeader('Cache-Control', 'no-store');
  const session = await startVoiceCallSession({
    visitorKey: rateLimitKey(request, 'voice-call'),
    useFallbackVoice: request.query.voice === 'fallback',
  });
  response.status(201).json(session);
});
