import express, { Router } from 'express';

import { rateLimit } from '../../middleware/rate-limit.js';
import { requireTrustedOrigin } from '../../middleware/same-origin.js';
import {
  confirmPaymentSent,
  createOrder,
  showReferrer,
  showTrackedOrder,
} from './orders.controller.js';

export const ordersRouter = Router();

ordersRouter.post(
  '/orders',
  requireTrustedOrigin,
  express.json({ limit: '16kb' }),
  rateLimit({ name: 'orders', limit: 10, windowSeconds: 3600 }),
  createOrder,
);

ordersRouter.get(
  '/orders/track/:token',
  rateLimit({ name: 'track', limit: 120, windowSeconds: 600 }),
  showTrackedOrder,
);

ordersRouter.post(
  '/orders/track/:token/payment-sent',
  requireTrustedOrigin,
  rateLimit({ name: 'payment-sent', limit: 20, windowSeconds: 600 }),
  confirmPaymentSent,
);

ordersRouter.get(
  '/referrals/:code',
  rateLimit({ name: 'referral-lookup', limit: 30, windowSeconds: 600 }),
  showReferrer,
);
