import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { env } from '../src/config/env.js';
import { describeGeminiFailure } from '../src/features/voice-call/voice-call.service.js';
import {
  ADMIN_PASSWORD,
  app,
  fakeWebmAudio,
  futureDate,
  orderPayload,
  postOrder,
  resetDatabase,
  signInAdmin,
  SITE_ORIGIN,
} from './helpers.js';

beforeEach(resetDatabase);

describe('admin sign-in', () => {
  it('refuses a wrong password and protects every admin route', async () => {
    const wrong = await request(app)
      .post('/api/admin/session')
      .set('Origin', SITE_ORIGIN)
      .send({ password: 'guess' });
    expect(wrong.status).toBe(401);

    const anonymous = await request(app).get('/api/admin/orders').set('Origin', SITE_ORIGIN);
    expect(anonymous.status).toBe(401);
  });

  it('sets a locked-down cookie on success', async () => {
    const response = await request(app)
      .post('/api/admin/session')
      .set('Origin', SITE_ORIGIN)
      .send({ password: ADMIN_PASSWORD });
    expect(response.status).toBe(200);
    const cookie = String(response.headers['set-cookie']);
    expect(cookie).toContain('gb_admin=');
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Strict');
    expect(cookie).toContain('Path=/api/admin');
  });

  it('slows down repeated guessing', async () => {
    const statuses: number[] = [];
    for (let attempt = 0; attempt < 6; attempt += 1) {
      const response = await request(app)
        .post('/api/admin/session')
        .set('Origin', SITE_ORIGIN)
        .send({ password: `guess-${attempt}` });
      statuses.push(response.status);
    }
    expect(statuses.at(-1)).toBe(429);
  });

  it('signs out every device at once', async () => {
    const agent = await signInAdmin();
    await agent.post('/api/admin/session/revoke-all').set('Origin', SITE_ORIGIN);
    expect((await agent.get('/api/admin/orders').set('Origin', SITE_ORIGIN)).status).toBe(401);
  });
});

describe('orders page', () => {
  it('lists orders, opens one and moves it through the statuses', async () => {
    const placed = await postOrder(orderPayload());
    const agent = await signInAdmin();

    const list = await agent.get('/api/admin/orders').set('Origin', SITE_ORIGIN);
    expect(list.status).toBe(200);
    expect(list.body.total).toBe(1);
    const [summary] = list.body.orders;
    expect(summary.orderNumber).toBe(placed.body.orderNumber);

    const search = await agent
      .get('/api/admin/orders')
      .query({ search: 'ada' })
      .set('Origin', SITE_ORIGIN);
    expect(search.body.total).toBe(1);

    const detail = await agent.get(`/api/admin/orders/${summary.id}`).set('Origin', SITE_ORIGIN);
    expect(detail.body.noteMessage).toBe('Happy birthday, Tolu!');
    expect(detail.body.items).toHaveLength(2);

    const updated = await agent
      .patch(`/api/admin/orders/${summary.id}/status`)
      .set('Origin', SITE_ORIGIN)
      .send({ status: 'preparing' });
    expect(updated.body.status).toBe('preparing');

    const tracked = await request(app).get(`/api/orders/track/${placed.body.trackingToken}`);
    expect(tracked.body.status).toBe('preparing');
    expect(tracked.body.history.map((event: { status: string }) => event.status)).toEqual([
      'received',
      'preparing',
    ]);
  });

  it("records the customer's transfer once and labels parfait-only orders as not baked", async () => {
    const placed = await postOrder(orderPayload());
    const token = placed.body.trackingToken;

    const before = await request(app).get(`/api/orders/track/${token}`);
    expect(before.body.paymentReportedAt).toBeNull();
    expect(before.body.isBaked).toBe(false);

    const first = await request(app)
      .post(`/api/orders/track/${token}/payment-sent`)
      .set('Origin', SITE_ORIGIN);
    expect(first.status).toBe(200);
    expect(first.body.paymentReportedAt).toEqual(expect.any(String));

    const again = await request(app)
      .post(`/api/orders/track/${token}/payment-sent`)
      .set('Origin', SITE_ORIGIN);
    expect(again.body.paymentReportedAt).toBe(first.body.paymentReportedAt);

    const baked = await postOrder(
      orderPayload({
        customer: { name: 'Bola Ade', phone: '0805 111 2222' },
        otherTreatCategories: ['cakes'],
        otherTreats: 'One small birthday cake',
      }),
    );
    const bakedTracked = await request(app).get(`/api/orders/track/${baked.body.trackingToken}`);
    expect(bakedTracked.body.isBaked).toBe(true);

    const prepaid = await postOrder(
      orderPayload({ customer: { name: 'Kemi Ola', phone: '0806 333 4444' }, paymentSent: true }),
    );
    const prepaidTracked = await request(app).get(
      `/api/orders/track/${prepaid.body.trackingToken}`,
    );
    expect(prepaidTracked.body.paymentReportedAt).toEqual(expect.any(String));
  });

  it('rejects unknown statuses and page sizes that are too big', async () => {
    await postOrder(orderPayload());
    const agent = await signInAdmin();
    const list = await agent.get('/api/admin/orders').set('Origin', SITE_ORIGIN);
    const bad = await agent
      .patch(`/api/admin/orders/${list.body.orders[0].id}/status`)
      .set('Origin', SITE_ORIGIN)
      .send({ status: 'stolen' });
    expect(bad.status).toBe(400);

    const huge = await agent
      .get('/api/admin/orders')
      .query({ pageSize: 10_000 })
      .set('Origin', SITE_ORIGIN);
    expect(huge.status).toBe(400);
  });

  it('saves settings and shows the next two weeks', async () => {
    const agent = await signInAdmin();
    const closed = futureDate(3);
    const saved = await agent
      .put('/api/admin/settings')
      .set('Origin', SITE_ORIGIN)
      .send({ dailyOrderLimit: 8, closedDates: [closed, closed] });
    expect(saved.body.dailyOrderLimit).toBe(8);
    expect(saved.body.closedDates).toEqual([closed]);

    const overview = await agent.get('/api/admin/overview').set('Origin', SITE_ORIGIN);
    expect(overview.body.days).toHaveLength(14);
    expect(overview.body.days.find((day: { date: string }) => day.date === closed).isClosed).toBe(
      true,
    );
  });

  it('reports WhatsApp alerts as off until a key is added', async () => {
    const agent = await signInAdmin();
    const session = await agent.get('/api/admin/session').set('Origin', SITE_ORIGIN);
    expect(session.body.whatsappAlerts).toBe('off');
    env.CALLMEBOT_API_KEY = 'abc';
    const after = await agent.get('/api/admin/session').set('Origin', SITE_ORIGIN);
    expect(after.body.whatsappAlerts).toBe('callmebot');
    env.CALLMEBOT_API_KEY = undefined;
  });
});

describe('voice notes', () => {
  function upload(audio: Buffer, seconds = 12) {
    return request(app)
      .post('/api/voice-notes')
      .set('Origin', SITE_ORIGIN)
      .set('Content-Type', 'audio/webm')
      .set('X-Duration-Seconds', String(seconds))
      .send(audio);
  }

  it('stores a recording, attaches it to an order and plays it back from a signed link', async () => {
    const audio = fakeWebmAudio(4096);
    const uploaded = await upload(audio);
    expect(uploaded.status).toBe(201);
    expect(uploaded.body.transcript).toBeNull();

    await postOrder(orderPayload({ voiceNoteId: uploaded.body.id }));
    const agent = await signInAdmin();
    const list = await agent.get('/api/admin/orders').set('Origin', SITE_ORIGIN);
    const detail = await agent
      .get(`/api/admin/orders/${list.body.orders[0].id}`)
      .set('Origin', SITE_ORIGIN);

    const listenUrl = new URL(detail.body.voiceNoteUrl);
    expect(listenUrl.origin).toBe('https://api.gbemibakes.test');

    const full = await request(app)
      .get(listenUrl.pathname + listenUrl.search)
      .buffer(true);
    expect(full.status).toBe(200);
    expect(full.headers['content-type']).toBe('audio/webm');
    expect(Number(full.headers['content-length'])).toBe(4096);

    const partial = await request(app)
      .get(listenUrl.pathname + listenUrl.search)
      .set('Range', 'bytes=0-99');
    expect(partial.status).toBe(206);
    expect(partial.headers['content-range']).toBe('bytes 0-99/4096');
  });

  it('refuses tampered links and non-audio files', async () => {
    const uploaded = await upload(fakeWebmAudio());
    const forged = await request(app).get(
      `/api/voice-notes/${uploaded.body.id}/audio?expires=9999999999&signature=forged`,
    );
    expect(forged.status).toBe(404);

    const html = await upload(Buffer.from('<html><script>alert(1)</script></html>'.repeat(10)));
    expect(html.status).toBe(400);

    const tooLong = await upload(fakeWebmAudio(), 600);
    expect(tooLong.status).toBe(400);
  });

  it('will not let one voice note be attached to two orders', async () => {
    const uploaded = await upload(fakeWebmAudio());
    expect((await postOrder(orderPayload({ voiceNoteId: uploaded.body.id }))).status).toBe(201);
    const second = await postOrder(
      orderPayload({
        voiceNoteId: uploaded.body.id,
        customer: { name: 'Bisi', phone: '08077776666' },
      }),
    );
    expect(second.body.error.code).toBe('invalid_voice_note');
  });
});

describe('voice call and housekeeping', () => {
  it('reports the voice assistant as off without a Gemini key', async () => {
    const response = await request(app).post('/api/voice-call/session').set('Origin', SITE_ORIGIN);
    expect(response.status).toBe(503);
    expect(response.body.error.code).toBe('voice_call_off');
  });

  describe('with a Gemini key', () => {
    const realKey = env.GEMINI_API_KEY;
    beforeEach(() => {
      env.GEMINI_API_KEY = 'test-gemini-key';
    });
    afterEach(() => {
      env.GEMINI_API_KEY = realKey;
      vi.restoreAllMocks();
    });

    const geminiRefuses = () =>
      vi
        .spyOn(globalThis, 'fetch')
        .mockResolvedValue(
          new Response(
            JSON.stringify({ error: { status: 'RESOURCE_EXHAUSTED', message: 'Quota exceeded' } }),
            { status: 429 },
          ),
        );

    it('never counts failed starts against a customer', async () => {
      geminiRefuses();
      for (let attempt = 0; attempt < 12; attempt += 1) {
        const response = await request(app)
          .post('/api/voice-call/session')
          .set('Origin', SITE_ORIGIN);
        expect(response.body.error.code).toBe('voice_call_failed');
        expect(response.body.error.message).not.toContain('Gemini');
      }
    });

    it('lets the owner test without limits and shows the real reason', async () => {
      geminiRefuses();
      const anonymous = await request(app)
        .post('/api/admin/voice-call/session')
        .set('Origin', SITE_ORIGIN);
      expect(anonymous.status).toBe(401);

      const agent = await signInAdmin();
      const owner = await agent.post('/api/admin/voice-call/session').set('Origin', SITE_ORIGIN);
      expect(owner.status).toBe(503);
      expect(owner.body.error.message).toContain('quota is used up');
    });

    it('mints a session for the owner past the customer limits', async () => {
      const fetchSpy = vi
        .spyOn(globalThis, 'fetch')
        .mockImplementation(
          async () => new Response(JSON.stringify({ name: 'auth_tokens/test' }), { status: 200 }),
        );
      const agent = await signInAdmin();
      for (let call = 0; call < 10; call += 1) {
        const owner = await agent.post('/api/admin/voice-call/session').set('Origin', SITE_ORIGIN);
        expect(owner.status).toBe(201);
        expect(owner.body.token).toBe('auth_tokens/test');
        expect(owner.body.setup.tools[0].functionDeclarations).toHaveLength(6);
      }

      const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
      expect(url).toBe('https://generativelanguage.googleapis.com/v1beta/auth_tokens');
      expect((init.headers as Record<string, string>)['x-goog-api-key']).toBe('test-gemini-key');
      const body = JSON.parse(String(init.body));
      expect(body.uses).toBe(1);
      expect(body.bidiGenerateContentSetup.model).toBe('models/gemini-3.8-live');
      expect(
        body.bidiGenerateContentSetup.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig
          .voiceName,
      ).toBe('Sulafat');
      expect(body.bidiGenerateContentSetup.systemInstruction.parts[0].text).toContain(
        'Nigerian woman',
      );
    });
  });

  it('explains Gemini refusals in plain words', () => {
    expect(describeGeminiFailure(400, { error: { message: 'API key not valid.' } })).toContain(
      'rejected the Gemini API key',
    );
    expect(describeGeminiFailure(403, null)).toContain('Live API');
    expect(describeGeminiFailure(null, null)).toContain('could not be reached');
  });

  it('runs cleanup only for the scheduler', async () => {
    expect((await request(app).get('/api/internal/cleanup')).status).toBe(404);
    const response = await request(app)
      .get('/api/internal/cleanup')
      .set('Authorization', 'Bearer test-cron-secret');
    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('voiceNotesDeleted');
  });

  it('reports health and sends security headers', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.headers['strict-transport-security']).toContain('max-age=63072000');
    expect(response.headers['x-powered-by']).toBeUndefined();
  });
});
