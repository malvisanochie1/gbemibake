import { sql } from 'drizzle-orm';
import type { Request, RequestHandler } from 'express';

import { db } from '../db/client.js';
import { fingerprint } from '../lib/crypto.js';
import { tooManyRequests } from '../lib/http-error.js';
import { clientIp } from './client-ip.js';

interface RateLimitRule {
  name: string;
  limit: number;
  windowSeconds: number;
}

/**
 * Counts one hit against a fixed window stored in Postgres, so every
 * serverless instance shares the same counters. Returns false when over.
 */
export async function consumeRateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const result = await db.execute<{ hits: number; window_started_at: string }>(sql`
    INSERT INTO rate_limits (key, window_started_at, hits)
    VALUES (${key}, now(), 1)
    ON CONFLICT (key) DO UPDATE SET
      hits = CASE
        WHEN rate_limits.window_started_at < now() - make_interval(secs => ${windowSeconds})
        THEN 1 ELSE rate_limits.hits + 1 END,
      window_started_at = CASE
        WHEN rate_limits.window_started_at < now() - make_interval(secs => ${windowSeconds})
        THEN now() ELSE rate_limits.window_started_at END
    RETURNING hits, window_started_at
  `);

  const row = result.rows[0];
  const hits = Number(row?.hits ?? 1);
  const startedAt = row ? new Date(row.window_started_at).getTime() : Date.now();
  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((startedAt + windowSeconds * 1000 - Date.now()) / 1000),
  );
  return { allowed: hits <= limit, retryAfterSeconds };
}

/** Gives back one hit, for attempts that failed through no fault of the visitor. */
export async function refundRateLimit(key: string): Promise<void> {
  await db.execute(sql`UPDATE rate_limits SET hits = GREATEST(hits - 1, 0) WHERE key = ${key}`);
}

export function rateLimitKey(request: Request, ruleName: string): string {
  return `${ruleName}:${fingerprint(clientIp(request))}`;
}

/** Per-visitor limit for one route. */
export function rateLimit(rule: RateLimitRule): RequestHandler {
  return async (request, _response, next) => {
    const outcome = await consumeRateLimit(
      rateLimitKey(request, rule.name),
      rule.limit,
      rule.windowSeconds,
    );
    if (!outcome.allowed) throw tooManyRequests(outcome.retryAfterSeconds);
    next();
  };
}
