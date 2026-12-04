import { verify as verifyArgon2 } from '@node-rs/argon2';
import { jwtVerify, SignJWT } from 'jose';

import { env } from '../../config/env.js';
import { getSettings } from './settings.repository.js';

const ISSUER = 'gbemibakes-api';
const AUDIENCE = 'gbemibakes-admin';
export const SESSION_TTL_SECONDS = 12 * 60 * 60;

const sessionKey = new TextEncoder().encode(env.SESSION_SECRET);

export async function isCorrectAdminPassword(password: string): Promise<boolean> {
  try {
    return await verifyArgon2(env.ADMIN_PASSWORD_HASH, password);
  } catch {
    return false;
  }
}

export async function issueAdminSession(): Promise<string> {
  const { adminSessionVersion } = await getSettings();
  return new SignJWT({ ver: adminSessionVersion })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject('owner')
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(sessionKey);
}

/** Valid only while unexpired and issued under the current session version. */
export async function isValidAdminSession(token: string): Promise<boolean> {
  try {
    const { payload } = await jwtVerify(token, sessionKey, {
      issuer: ISSUER,
      audience: AUDIENCE,
      algorithms: ['HS256'],
    });
    const { adminSessionVersion } = await getSettings();
    return payload.sub === 'owner' && payload.ver === adminSessionVersion;
  } catch {
    return false;
  }
}
