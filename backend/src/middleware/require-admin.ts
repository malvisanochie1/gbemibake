import type { CookieOptions, Request, RequestHandler } from 'express';

import { isProduction } from '../config/env.js';
import { isValidAdminSession, SESSION_TTL_SECONDS } from '../features/admin/admin-auth.service.js';
import { unauthorized } from '../lib/http-error.js';

export const ADMIN_COOKIE = 'gb_admin';

export const adminCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: 'strict',
  path: '/api/admin',
  maxAge: SESSION_TTL_SECONDS * 1000,
};

export function readCookie(request: Request, name: string): string | undefined {
  const header = request.header('cookie');
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const [rawName, ...rawValue] = part.trim().split('=');
    if (rawName === name) return decodeURIComponent(rawValue.join('='));
  }
  return undefined;
}

export const requireAdmin: RequestHandler = async (request, _response, next) => {
  const token = readCookie(request, ADMIN_COOKIE);
  if (!token || !(await isValidAdminSession(token))) throw unauthorized();
  next();
};
