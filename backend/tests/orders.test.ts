import { randomUUID } from 'node:crypto';

import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { env } from '../src/config/env.js';
import { updateSettings } from '../src/features/admin/settings.repository.js';
import { findOrderByIdempotencyKey } from '../src/features/orders/orders.repository.js';
import { app, futureDate, orderPayload, postOrder, resetDatabase, SITE_ORIGIN } from './helpers.js';

beforeEach(resetDatabase);
afterEach(() => {
  vi.unstubAllGlobals();
  env.CALLMEBOT_API_KEY = undefined;
});

describe('catalogue', () => {
  it('serves products, promo and the booking window', async () => {
    const response = await request(app).get('/api/catalog');
    expect(response.status).toBe(200);
    expect(response.body.products).toHaveLength(2);
    expect(response.body.availability.minDate).toBe(futureDate(1));
    expect(response.body.voiceCall.isEnabled).toBe(false);
    expect(response.body.voiceNotes.isTranscriptionEnabled).toBe(false);
  });
});

describe('placing an order', () => {
  it('prices the order on the server and returns tracking and referral details', async () => {
    const response = await postOrder(orderPayload());
    expect(response.status).toBe(201);
    expect(response.body.orderNumber).toMatch(/^GB-[2-9A-Z]{6}$/);
    expect(response.body.trackingToken).toMatch(/^[\w-]{32}$/);
    expect(response.body.referralCode).toMatch(/^[2-9A-Z]{6}$/);

    const isPromo = Date.now() <= Date.parse('2026-12-18T23:59:59+01:00');
    expect(response.body.totalKobo).toBe(isPromo ? 1_170_000 : 1_300_000);
  });

  it('rejects tampered prices and unknown fields', async () => {
    const tampered = await postOrder(orderPayload({ totalKobo: 100 }));
    expect(tampered.status).toBe(400);

    const badItem = await postOrder(
      orderPayload({ items: [{ slug: 'fruit-parfait', quantity: 1, unitPriceKobo: 1 }] }),
    );
    expect(badItem.status).toBe(400);
  });

  it.each([
    ['zero quantity', { items: [{ slug: 'fruit-parfait', quantity: 0 }] }],
    ['negative quantity', { items: [{ slug: 'fruit-parfait', quantity: -3 }] }],
    ['huge quantity', { items: [{ slug: 'fruit-parfait', quantity: 9999 }] }],
    ['unknown product', { items: [{ slug: 'gold-cake', quantity: 1 }] }],
    ['empty order', { items: [] }],
    ['bad date', { neededOn: '2026-02-30' }],
    ['past date', { neededOn: '2020-01-01' }],
    ['bad phone', { customer: { name: 'Ada', phone: '12' } }],
    ['very long name', { customer: { name: 'A'.repeat(500), phone: '08031234567' } }],
  ])('rejects %s', async (_label, overrides) => {
    const response = await postOrder(orderPayload(overrides));
    expect(response.status).toBe(400);
    expect(response.body.error.message).toBeTypeOf('string');
  });

  it('accepts a request-only order for unpriced treats', async () => {
    const response = await postOrder(
      orderPayload({
        items: [],
        otherTreatCategories: ['cakes'],
        otherTreats: 'Chocolate cake for 10 people',
      }),
    );
    expect(response.status).toBe(201);
    expect(response.body.totalKobo).toBe(0);
    expect(response.body.hasOtherTreats).toBe(true);
  });

  it('returns the same order when a request is retried', async () => {
    const payload = orderPayload();
    const first = await postOrder(payload);
    const second = await postOrder(payload);
    expect(second.status).toBe(200);
    expect(second.body.orderNumber).toBe(first.body.orderNumber);
    expect(second.body.trackingToken).toBe(first.body.trackingToken);
  });

  it('silently drops bot submissions caught by the hidden field', async () => {
    const payload = orderPayload({ website: 'http://spam.example' });
    const response = await postOrder(payload);
    expect(response.status).toBe(201);
    expect(await findOrderByIdempotencyKey(payload.idempotencyKey as string)).toBeUndefined();
  });

  it('blocks requests from other websites', async () => {
    const response = await request(app)
      .post('/api/orders')
      .set('Origin', 'https://evil.example')
      .send(orderPayload());
    expect(response.status).toBe(403);
  });

  it('stops taking orders for a day once the daily limit is reached', async () => {
    await updateSettings({ dailyOrderLimit: 1 });
    const neededOn = futureDate(4);
    expect((await postOrder(orderPayload({ neededOn }))).status).toBe(201);

    const full = await postOrder(
      orderPayload({ neededOn, customer: { name: 'Bayo', phone: '08091112222' } }),
    );
    expect(full.status).toBe(409);
    expect(full.body.error.code).toBe('date_full');

    const catalog = await request(app).get('/api/catalog');
    expect(catalog.body.availability.fullDates).toContain(neededOn);
  });

  it('lets only one of two simultaneous orders take the last slot', async () => {
    await updateSettings({ dailyOrderLimit: 1 });
    const neededOn = futureDate(5);
    const results = await Promise.all([
      postOrder(orderPayload({ neededOn })),
      postOrder(orderPayload({ neededOn, customer: { name: 'Kemi', phone: '08070001111' } })),
    ]);
    expect(results.map((result) => result.status).sort()).toEqual([201, 409]);
  });

  it('refuses closed days and paused ordering', async () => {
    const closedDay = futureDate(6);
    await updateSettings({ closedDates: [closedDay] });
    expect((await postOrder(orderPayload({ neededOn: closedDay }))).body.error.code).toBe(
      'date_closed',
    );

    await updateSettings({ isAcceptingOrders: false });
    expect((await postOrder(orderPayload())).body.error.code).toBe('not_accepting');
  });
});

describe('referrals', () => {
  it('links a new order to the customer who shared the code', async () => {
    const first = await postOrder(orderPayload());
    const code = first.body.referralCode as string;

    const lookup = await request(app).get(`/api/referrals/${code.toLowerCase()}`);
    expect(lookup.status).toBe(200);
    expect(lookup.body.firstName).toBe('Ada');

    const referred = await postOrder(
      orderPayload({
        referralCode: code,
        customer: { name: 'Chidi Okafor', phone: '08099998888' },
      }),
    );
    expect(referred.status).toBe(201);
    expect(referred.body.referralCode).not.toBe(code);
  });

  it('rejects unknown codes and ignores self-referrals', async () => {
    const unknown = await postOrder(orderPayload({ referralCode: 'NOPE99' }));
    expect(unknown.body.error.code).toBe('invalid_referral');

    const first = await postOrder(orderPayload());
    const self = await postOrder(orderPayload({ referralCode: first.body.referralCode }));
    expect(self.status).toBe(201);
    expect(self.body.referralCode).toBe(first.body.referralCode);
  });
});

describe('tracking', () => {
  it('shows the order without personal contact details', async () => {
    const placed = await postOrder(orderPayload());
    const response = await request(app).get(`/api/orders/track/${placed.body.trackingToken}`);
    expect(response.status).toBe(200);
    expect(response.body.orderNumber).toBe(placed.body.orderNumber);
    expect(response.body.status).toBe('received');
    expect(response.body.firstName).toBe('Ada');
    expect(JSON.stringify(response.body)).not.toContain('803');
  });

  it('does not reveal anything for a wrong token', async () => {
    const response = await request(app).get(`/api/orders/track/${'x'.repeat(32)}`);
    expect(response.status).toBe(404);
  });
});

describe('WhatsApp alerts', () => {
  async function waitForStatus(idempotencyKey: string, wanted: string) {
    for (let attempt = 0; attempt < 40; attempt += 1) {
      const order = await findOrderByIdempotencyKey(idempotencyKey);
      if (order?.notificationStatus === wanted) return order;
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    throw new Error(`Notification never reached "${wanted}"`);
  }

  it('skips quietly when no key is set, and the order still succeeds', async () => {
    const payload = orderPayload();
    expect((await postOrder(payload)).status).toBe(201);
    await waitForStatus(payload.idempotencyKey as string, 'skipped');
  });

  it('sends the full order through CallMeBot once its key is added', async () => {
    env.CALLMEBOT_API_KEY = '123456';
    const fetchMock = vi.fn(
      async (_url: string | URL) => new Response('Message queued. You will receive it shortly.'),
    );
    vi.stubGlobal('fetch', fetchMock);

    const payload = orderPayload();
    await postOrder(payload);
    await waitForStatus(payload.idempotencyKey as string, 'sent');

    const url = new URL(String(fetchMock.mock.calls[0]?.[0]));
    expect(url.hostname).toBe('api.callmebot.com');
    expect(url.searchParams.get('phone')).toBe('+2348050775021');
    expect(url.searchParams.get('apikey')).toBe('123456');
    expect(url.searchParams.get('text')).toContain('Ada Obi');
  });

  it('records a failure without affecting the order', async () => {
    env.CALLMEBOT_API_KEY = 'wrong';
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('APIKey is invalid')),
    );
    const payload = orderPayload();
    expect((await postOrder(payload)).status).toBe(201);
    const order = await waitForStatus(payload.idempotencyKey as string, 'failed');
    expect(order.notificationError).toContain('CallMeBot');
  });
});

describe('abuse limits', () => {
  it('caps orders from one phone number per day', async () => {
    const statuses: number[] = [];
    for (let index = 0; index < 7; index += 1) {
      statuses.push((await postOrder(orderPayload({ idempotencyKey: randomUUID() }))).status);
    }
    expect(statuses.slice(0, 6).every((status) => status === 201)).toBe(true);
    expect(statuses[6]).toBe(429);
  });

  it('rejects oversized bodies', async () => {
    const response = await request(app)
      .post('/api/orders')
      .set('Origin', SITE_ORIGIN)
      .set('Content-Type', 'application/json')
      .send(JSON.stringify(orderPayload({ otherTreats: 'x'.repeat(40_000) })));
    expect(response.status).toBe(413);
  });
});
