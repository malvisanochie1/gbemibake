import { randomUUID } from 'node:crypto';

import { sql } from 'drizzle-orm';
import request from 'supertest';

import { createApp } from '../src/create-app.js';
import { db } from '../src/db/client.js';
import { runMigrations } from '../src/db/migrate.js';
import { addDays, businessToday } from '../src/lib/business-time.js';

export const app = createApp();
export const SITE_ORIGIN = 'https://gbemibakes.test';
export const ADMIN_PASSWORD = 'correct horse battery staple';

let isMigrated = false;

export async function resetDatabase() {
  if (!isMigrated) {
    await runMigrations();
    isMigrated = true;
  }
  await db.execute(sql`
    TRUNCATE order_items, order_status_events, orders, customers, voice_notes,
      rate_limits, audit_log, shop_settings RESTART IDENTITY CASCADE
  `);
}

export function futureDate(daysAhead = 3): string {
  return addDays(businessToday(), daysAhead);
}

export function orderPayload(overrides: Record<string, unknown> = {}) {
  return {
    idempotencyKey: randomUUID(),
    items: [
      { slug: 'fruit-parfait', quantity: 2 },
      { slug: 'cake-parfait', quantity: 1 },
    ],
    customer: { name: 'Ada Obi', phone: '0803 123 4567' },
    neededOn: futureDate(),
    noteMessage: 'Happy birthday, Tolu!',
    ...overrides,
  };
}

export function postOrder(body: unknown) {
  return request(app)
    .post('/api/orders')
    .set('Origin', SITE_ORIGIN)
    .send(body as object);
}

export async function signInAdmin() {
  const agent = request.agent(app);
  const response = await agent
    .post('/api/admin/session')
    .set('Origin', SITE_ORIGIN)
    .send({ password: ADMIN_PASSWORD });
  if (response.status !== 200) throw new Error(`Admin sign-in failed: ${response.status}`);
  return agent;
}

/** A minimal valid WebM header followed by filler, enough for format detection. */
export function fakeWebmAudio(bytes = 2048): Buffer {
  const audio = Buffer.alloc(bytes, 1);
  audio.writeUInt32BE(0x1a45dfa3, 0);
  return audio;
}
