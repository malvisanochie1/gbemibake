import { ORDER_LIMITS } from '../../config/business.js';
import { publicApiUrl } from '../../config/env.js';
import { safeEqual, sign } from '../../lib/crypto.js';

const DAY_SECONDS = 86_400;

/** A listen link that can't be guessed and stops working when the note is deleted. */
export function voiceNoteListenUrl(voiceNoteId: string, now = Date.now()): string {
  const expires = Math.floor(now / 1000) + ORDER_LIMITS.voiceNoteRetentionDays * DAY_SECONDS;
  const url = new URL(`/api/voice-notes/${voiceNoteId}/audio`, publicApiUrl);
  url.searchParams.set('expires', String(expires));
  url.searchParams.set('signature', sign(`voice:${voiceNoteId}:${expires}`));
  return url.toString();
}

export function isValidListenSignature(
  voiceNoteId: string,
  expires: string,
  signature: string,
  now = Date.now(),
): boolean {
  if (!/^\d{9,11}$/.test(expires)) return false;
  if (Number(expires) * 1000 < now) return false;
  return safeEqual(sign(`voice:${voiceNoteId}:${expires}`), signature);
}
