import type { RequestHandler } from 'express';
import { z } from 'zod';

import { HttpError, notFound, tooManyRequests } from '../../lib/http-error.js';
import { consumeRateLimit, rateLimitKey } from '../../middleware/rate-limit.js';
import { ADMIN_COOKIE, adminCookieOptions } from '../../middleware/require-admin.js';
import { activeAlertChannel, sendNewOrderAlert } from '../notifications/notification.service.js';
import { findOrderById } from '../orders/orders.repository.js';
import { isCorrectAdminPassword, issueAdminSession } from './admin-auth.service.js';
import {
  listOrdersQuerySchema,
  loginSchema,
  updateSettingsSchema,
  updateStatusSchema,
} from './admin.schema.js';
import {
  changeOrderStatus,
  getOrderDetail,
  getOrdersPage,
  getOverview,
  readSettings,
  saveSettings,
} from './admin.service.js';
import { recordAudit } from './audit.repository.js';
import { bumpAdminSessionVersion } from './settings.repository.js';

const LOGIN_WINDOW_SECONDS = 15 * 60;

export const login: RequestHandler = async (request, response) => {
  const perVisitor = await consumeRateLimit(
    rateLimitKey(request, 'admin-login'),
    5,
    LOGIN_WINDOW_SECONDS,
  );
  const overall = await consumeRateLimit('admin-login:all', 30, LOGIN_WINDOW_SECONDS);
  if (!perVisitor.allowed || !overall.allowed) {
    throw tooManyRequests(Math.max(perVisitor.retryAfterSeconds, overall.retryAfterSeconds));
  }

  const { password } = loginSchema.parse(request.body);
  if (!(await isCorrectAdminPassword(password))) {
    await recordAudit('admin.login_failed', null);
    throw new HttpError(401, 'wrong_password', 'That password is not correct.');
  }

  await recordAudit('admin.login', null);
  response.cookie(ADMIN_COOKIE, await issueAdminSession(), adminCookieOptions);
  response.json({ isSignedIn: true });
};

export const logout: RequestHandler = (_request, response) => {
  response.clearCookie(ADMIN_COOKIE, { ...adminCookieOptions, maxAge: undefined });
  response.json({ isSignedIn: false });
};

export const logoutEverywhere: RequestHandler = async (_request, response) => {
  await bumpAdminSessionVersion();
  await recordAudit('admin.logout_everywhere', null);
  response.clearCookie(ADMIN_COOKIE, { ...adminCookieOptions, maxAge: undefined });
  response.json({ isSignedIn: false });
};

export const showSession: RequestHandler = (_request, response) => {
  const channel = activeAlertChannel();
  response.json({ isSignedIn: true, whatsappAlerts: channel ? channel.name : 'off' });
};

export const listOrders: RequestHandler = async (request, response) => {
  const filter = listOrdersQuerySchema.parse(request.query);
  response.json(await getOrdersPage(filter));
};

export const showOrder: RequestHandler = async (request, response) => {
  const id = z.uuid().safeParse(request.params.id);
  if (!id.success) throw notFound("We couldn't find that order.");
  response.json(await getOrderDetail(id.data));
};

export const updateOrderStatus: RequestHandler = async (request, response) => {
  const id = z.uuid().safeParse(request.params.id);
  if (!id.success) throw notFound("We couldn't find that order.");
  const { status } = updateStatusSchema.parse(request.body);
  response.json(await changeOrderStatus(id.data, status));
};

export const resendAlert: RequestHandler = async (request, response) => {
  const id = z.uuid().safeParse(request.params.id);
  if (!id.success || !(await findOrderById(id.data)))
    throw notFound("We couldn't find that order.");
  if (!activeAlertChannel()) {
    throw new HttpError(409, 'alerts_off', 'WhatsApp alerts are not switched on yet.');
  }
  await sendNewOrderAlert(id.data);
  response.json(await getOrderDetail(id.data));
};

export const showOverview: RequestHandler = async (_request, response) => {
  response.json(await getOverview());
};

export const showSettings: RequestHandler = async (_request, response) => {
  response.json(await readSettings());
};

export const updateSettings: RequestHandler = async (request, response) => {
  const update = updateSettingsSchema.parse(request.body);
  response.json(await saveSettings(update));
};
