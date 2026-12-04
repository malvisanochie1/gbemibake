import { env } from '../config/env.js';
import { HttpError } from './http-error.js';

const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

/** Cloudflare Turnstile check; skipped entirely until a secret key is configured. */
export async function verifyHumanCheck(token: string | undefined, ip: string): Promise<void> {
  if (!env.TURNSTILE_SECRET_KEY) return;
  if (!token) throw new HttpError(400, 'human_check_required', 'Please complete the quick check.');

  const body = new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: token });
  if (ip !== 'unknown') body.set('remoteip', ip);

  const response = await fetch(VERIFY_URL, {
    method: 'POST',
    body,
    signal: AbortSignal.timeout(6_000),
  }).catch(() => null);
  const result = (await response?.json().catch(() => null)) as { success?: boolean } | null;

  if (!result?.success) {
    throw new HttpError(400, 'human_check_failed', 'The quick check failed. Please try again.');
  }
}
