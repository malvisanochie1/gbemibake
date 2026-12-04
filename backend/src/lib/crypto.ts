import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';

import { env } from '../config/env.js';

// No 0/O or 1/I/L, so codes read cleanly over the phone.
const CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

export function randomCode(length: number): string {
  let code = '';
  for (let index = 0; index < length; index += 1) {
    code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  }
  return code;
}

export function randomToken(bytes = 24): string {
  return randomBytes(bytes).toString('base64url');
}

export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

/** Keyed hash so stored IP fingerprints can't be reversed with a lookup table. */
export function fingerprint(value: string): string {
  return createHmac('sha256', env.SIGNING_SECRET).update(`fp:${value}`).digest('hex').slice(0, 32);
}

export function sign(payload: string): string {
  return createHmac('sha256', env.SIGNING_SECRET).update(payload).digest('base64url');
}

export function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
