import type { RequestHandler } from 'express';

import { runInBackground } from '../../lib/background.js';
import { HttpError } from '../../lib/http-error.js';
import { verifyHumanCheck } from '../../lib/human-check.js';
import { normalisePhone } from '../../lib/phone.js';
import { clientIp } from '../../middleware/client-ip.js';
import { consumeRateLimit } from '../../middleware/rate-limit.js';
import { sendNewOrderAlert } from '../notifications/notification.service.js';
import { createOrderSchema, referralCodeSchema, trackingTokenSchema } from './orders.schema.js';
import { getReferrer, getTrackedOrder, placeOrder, reportPayment } from './orders.service.js';

const ORDERS_PER_PHONE_PER_DAY = 6;

export const createOrder: RequestHandler = async (request, response) => {
  const input = createOrderSchema.parse(request.body);

  // Bots that fill the hidden field get a convincing but empty success.
  if (input.website) {
    response.status(201).json({ orderNumber: 'GB-RECEIVED', trackingToken: '', referralCode: '' });
    return;
  }

  await verifyHumanCheck(input.humanCheckToken, clientIp(request));

  const phone = normalisePhone(input.customer.phone);
  if (phone) {
    const perPhone = await consumeRateLimit(
      `order-phone:${phone}`,
      ORDERS_PER_PHONE_PER_DAY,
      86_400,
    );
    if (!perPhone.allowed) {
      throw new HttpError(
        429,
        'rate_limited',
        'You have placed several orders today. Please message us on WhatsApp for more.',
        { retryAfterSeconds: perPhone.retryAfterSeconds },
      );
    }
  }

  const placed = await placeOrder(input);
  if (!placed.isReplay) runInBackground(() => sendNewOrderAlert(placed.order.id));

  response.status(placed.isReplay ? 200 : 201).json({
    orderNumber: placed.order.orderNumber,
    trackingToken: placed.trackingToken,
    referralCode: placed.referralCode,
    neededOn: placed.order.neededOn,
    totalKobo: placed.order.totalKobo,
    hasOtherTreats: Boolean(placed.order.otherTreats),
  });
};

export const showTrackedOrder: RequestHandler = async (request, response) => {
  const token = trackingTokenSchema.parse(request.params.token);
  response.setHeader('Cache-Control', 'no-store');
  response.json(await getTrackedOrder(token));
};

export const confirmPaymentSent: RequestHandler = async (request, response) => {
  const token = trackingTokenSchema.parse(request.params.token);
  response.setHeader('Cache-Control', 'no-store');
  response.json(await reportPayment(token));
};

export const showReferrer: RequestHandler = async (request, response) => {
  const code = referralCodeSchema.parse(request.params.code);
  response.json(await getReferrer(code));
};
