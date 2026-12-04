import express, { Router } from 'express';

import { rateLimit } from '../../middleware/rate-limit.js';
import { requireAdmin } from '../../middleware/require-admin.js';
import { requireTrustedOrigin } from '../../middleware/same-origin.js';
import {
  listOrders,
  login,
  logout,
  logoutEverywhere,
  resendAlert,
  showOrder,
  showOverview,
  showSession,
  showSettings,
  updateOrderStatus,
  updateSettings,
} from './admin.controller.js';
import { startVoiceCallSession } from '../voice-call/voice-call.service.js';

export const adminRouter = Router();

adminRouter.use((_request, response, next) => {
  response.setHeader('Cache-Control', 'no-store');
  next();
});
adminRouter.use(requireTrustedOrigin);
adminRouter.use(express.json({ limit: '8kb' }));

adminRouter.post('/session', login);
adminRouter.delete('/session', logout);

adminRouter.use(requireAdmin);
adminRouter.use(rateLimit({ name: 'admin', limit: 600, windowSeconds: 600 }));

adminRouter.get('/session', showSession);
adminRouter.post('/session/revoke-all', logoutEverywhere);
adminRouter.get('/overview', showOverview);
adminRouter.get('/orders', listOrders);
adminRouter.get('/orders/:id', showOrder);
adminRouter.patch('/orders/:id/status', updateOrderStatus);
adminRouter.post('/orders/:id/resend-alert', resendAlert);
adminRouter.get('/settings', showSettings);
adminRouter.put('/settings', updateSettings);

// The owner's own test calls: no hourly or daily cap, and the real reason on failure.
adminRouter.post('/voice-call/session', async (request, response) => {
  response.status(201).json(
    await startVoiceCallSession({
      isOwner: true,
      useFallbackVoice: request.query.voice === 'fallback',
    }),
  );
});
