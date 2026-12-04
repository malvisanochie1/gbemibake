import express, { Router } from 'express';

import { ORDER_LIMITS } from '../../config/business.js';
import { rateLimit } from '../../middleware/rate-limit.js';
import { requireTrustedOrigin } from '../../middleware/same-origin.js';
import { streamVoiceNote, uploadVoiceNote } from './voice-notes.controller.js';

export const voiceNotesRouter = Router();

voiceNotesRouter.post(
  '/voice-notes',
  requireTrustedOrigin,
  rateLimit({ name: 'voice-upload', limit: 8, windowSeconds: 3600 }),
  express.raw({
    type: ['audio/*', 'video/webm', 'video/mp4', 'application/octet-stream'],
    limit: ORDER_LIMITS.voiceNoteMaxBytes,
  }),
  uploadVoiceNote,
);

voiceNotesRouter.get(
  '/voice-notes/:id/audio',
  rateLimit({ name: 'voice-listen', limit: 120, windowSeconds: 600 }),
  streamVoiceNote,
);
