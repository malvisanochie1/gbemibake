import { describe, expect, it } from 'vitest';

import { buildOrderMessage } from '../src/features/notifications/order-message.js';
import { priceOrder } from '../src/features/orders/order-pricing.js';
import { detectAudioMimeType } from '../src/features/voice-notes/audio-format.js';
import { addDays, businessToday, isValidIsoDate } from '../src/lib/business-time.js';
import { formatNaira } from '../src/lib/money.js';
import { formatPhoneForDisplay, normalisePhone } from '../src/lib/phone.js';
import { fakeWebmAudio } from './helpers.js';

describe('pricing', () => {
  const items = [
    { slug: 'fruit-parfait' as const, quantity: 2 },
    { slug: 'cake-parfait' as const, quantity: 1 },
  ];

  it('applies 10% off during the promo', () => {
    const price = priceOrder(items, new Date('2026-12-10T12:00:00+01:00'));
    expect(price.subtotalKobo).toBe(1_300_000);
    expect(price.discountKobo).toBe(130_000);
    expect(price.totalKobo).toBe(1_170_000);
    expect(price.promoApplied).toBe(true);
  });

  it('charges full price outside the promo window', () => {
    const before = priceOrder(items, new Date('2026-12-03T23:59:00+01:00'));
    const after = priceOrder(items, new Date('2026-12-19T00:00:01+01:00'));
    expect(before.promoApplied).toBe(false);
    expect(after.promoApplied).toBe(false);
    expect(after.totalKobo).toBe(1_300_000);
  });

  it('includes the last second of 18th December', () => {
    expect(priceOrder(items, new Date('2026-12-18T23:59:58+01:00')).promoApplied).toBe(true);
  });
});

describe('phone numbers', () => {
  it.each([
    ['08050775021', '2348050775021'],
    ['0805 077 5021', '2348050775021'],
    ['+234 805 077 5021', '2348050775021'],
    ['8050775021', '2348050775021'],
    ['+44 7700 900123', '447700900123'],
  ])('normalises %s', (input, expected) => {
    expect(normalisePhone(input)).toBe(expected);
  });

  it.each(['12345', 'not a phone', '0605077502', '+234 123'])('rejects %s', (input) => {
    expect(normalisePhone(input)).toBeNull();
  });

  it('formats Nigerian numbers the local way', () => {
    expect(formatPhoneForDisplay('2348050775021')).toBe('0805 077 5021');
  });
});

describe('dates and money', () => {
  it('validates real calendar dates only', () => {
    expect(isValidIsoDate('2026-12-31')).toBe(true);
    expect(isValidIsoDate('2026-02-30')).toBe(false);
    expect(isValidIsoDate('31-12-2026')).toBe(false);
  });

  it('uses Lagos time for "today"', () => {
    expect(businessToday(new Date('2026-12-04T23:30:00Z'))).toBe('2026-12-05');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('formats naira from kobo', () => {
    expect(formatNaira(500_000)).toBe('₦5,000');
  });
});

describe('audio format detection', () => {
  it('recognises recordings by their bytes', () => {
    expect(detectAudioMimeType(fakeWebmAudio())).toBe('audio/webm');
    const mp4 = Buffer.alloc(32);
    mp4.write('ftyp', 4, 'ascii');
    expect(detectAudioMimeType(mp4)).toBe('audio/mp4');
    expect(detectAudioMimeType(Buffer.from('<script>alert(1)</script>'))).toBeNull();
  });
});

describe('owner WhatsApp message', () => {
  it('lists everything the owner needs', () => {
    const text = buildOrderMessage({
      id: '00000000-0000-4000-8000-000000000000',
      orderNumber: 'GB-ABC234',
      customerName: 'Ada Obi',
      customerPhone: '2348031234567',
      neededOn: '2026-12-12',
      deliveryNotes: 'Lekki Phase 1',
      items: [{ productName: 'Fruit Parfait', quantity: 2, lineTotalKobo: 1_000_000 }],
      otherTreatCategories: ['cakes'],
      otherTreats: 'A small red velvet cake that says Happy Birthday',
      noteMessage: 'Love you, mum',
      subtotalKobo: 1_000_000,
      discountKobo: 100_000,
      totalKobo: 900_000,
      promoApplied: true,
      referrerName: 'Tolu',
      voiceNoteUrl: 'https://api.gbemibakes.test/api/voice-notes/x/audio',
      voiceTranscript: 'Please add extra cream',
    });
    for (const expected of [
      'GB-ABC234',
      'Ada Obi',
      '0803 123 4567',
      'Sat, 12 Dec 2026',
      '2 × Fruit Parfait: ₦10,000',
      'Other treats (Cakes)',
      'Promo 10% off: −₦1,000',
      'Total: ₦9,000',
      'Love you, mum',
      'Referred by Tolu',
      'Please add extra cream',
      'Lekki Phase 1',
      'https://gbemibakes.test/admin?order=',
    ]) {
      expect(text).toContain(expected);
    }
  });
});
