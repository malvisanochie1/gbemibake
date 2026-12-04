import type { RequestHandler } from 'express';

import { env } from '../config/env.js';
import { HttpError } from '../lib/http-error.js';

const trustedOrigins = new Set([new URL(env.PUBLIC_SITE_URL).origin, ...env.ALLOWED_ORIGINS]);

/**
 * Blocks cross-site form posts (CSRF) on state-changing requests: the
 * browser always sends Origin on them, and only our own site is accepted.
 */
export const requireTrustedOrigin: RequestHandler = (request, _response, next) => {
  if (request.method === 'GET' || request.method === 'HEAD' || request.method === 'OPTIONS') {
    next();
    return;
  }
  const origin = request.header('origin');
  if (!origin || !trustedOrigins.has(origin)) {
    throw new HttpError(403, 'forbidden_origin', 'This request was blocked.');
  }
  next();
};

export function isTrustedOrigin(origin: string | undefined): boolean {
  return origin !== undefined && trustedOrigins.has(origin);
}
