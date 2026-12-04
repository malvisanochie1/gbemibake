import { describe, expect, it } from 'vitest';

import {
  draftReducer,
  EMPTY_DRAFT,
  previewPrice,
  stepProblem,
  toOrderRequest,
  type DraftAction,
  type OrderDraft,
} from '@/features/order/order-draft';
import { createAssistantToolHandler } from '@/features/order/voice-call/assistant-tools';
import type { Catalog } from '@/lib/api/orders.api';

const catalog: Catalog = {
  products: [
    { slug: 'fruit-parfait', name: 'Fruit Parfait', unitPriceKobo: 500_000 },
    { slug: 'cake-parfait', name: 'Cake Parfait', unitPriceKobo: 300_000 },
  ],
  requestCategories: [
    { slug: 'cakes', name: 'Cakes' },
    { slug: 'pies', name: 'Pies' },
  ],
  promo: { title: 'Christmas & Birthday Promo', discountPercent: 10, endsAt: '', isActive: true },
  extraTreats: [],
  availability: {
    isAcceptingOrders: true,
    minDate: '2026-12-05',
    maxDate: '2027-02-02',
    closedDates: ['2026-12-25'],
    fullDates: ['2026-12-12'],
  },
  voiceNotes: { maxSeconds: 120, isTranscriptionEnabled: false },
  voiceCall: { isEnabled: true, maxSeconds: 300 },
  isHumanCheckRequired: false,
};

function harness() {
  let draft: OrderDraft = EMPTY_DRAFT;
  const dispatch = (action: DraftAction) => {
    draft = draftReducer(draft, action);
  };
  const placed: OrderDraft[] = [];
  const handle = createAssistantToolHandler({
    getDraft: () => draft,
    catalog,
    dispatch,
    placeOrder: async () => {
      placed.push(draft);
      return { ok: true, orderNumber: 'GB-TEST22' };
    },
  });
  return { handle, getDraft: () => draft, placed };
}

describe('order draft', () => {
  it('clamps quantities and drops zero lines', () => {
    let draft = draftReducer(EMPTY_DRAFT, {
      type: 'setQuantity',
      slug: 'fruit-parfait',
      quantity: 99,
    });
    expect(draft.quantities['fruit-parfait']).toBe(50);
    draft = draftReducer(draft, { type: 'setQuantity', slug: 'fruit-parfait', quantity: -1 });
    expect(draft.quantities).toEqual({});
  });

  it('previews the promo price the same way the server does', () => {
    const draft = draftReducer(EMPTY_DRAFT, {
      type: 'setQuantity',
      slug: 'fruit-parfait',
      quantity: 2,
    });
    const price = previewPrice(draft, catalog);
    expect(price.subtotalKobo).toBe(1_000_000);
    expect(price.discountKobo).toBe(100_000);
    expect(price.totalKobo).toBe(900_000);
  });

  it('explains what is missing at each step', () => {
    expect(stepProblem('treats', EMPTY_DRAFT, catalog)).toMatch(/at least one treat/);
    expect(stepProblem('date', { ...EMPTY_DRAFT, neededOn: '2026-12-12' }, catalog)).toMatch(
      /not available/,
    );
    expect(stepProblem('details', { ...EMPTY_DRAFT, name: 'Ada', phone: '12' }, catalog)).toMatch(
      /phone/,
    );
  });

  it('builds a clean request without empty optional fields', () => {
    const request = toOrderRequest(
      {
        ...EMPTY_DRAFT,
        quantities: { 'cake-parfait': 1 },
        name: ' Ada ',
        phone: '0803',
        neededOn: '2026-12-07',
        referralCode: 'abc123',
      },
      '00000000-0000-4000-8000-000000000000',
    );
    expect(request.customer.name).toBe('Ada');
    expect(request.referralCode).toBe('ABC123');
    expect(request.noteMessage).toBeUndefined();
    expect(request.voiceTranscript).toBeUndefined();
  });
});

describe('voice assistant tools', () => {
  it('fills the order the customer sees, step by step, then places it', async () => {
    const { handle, getDraft, placed } = harness();

    await handle('update_order', {
      items: [{ slug: 'fruit-parfait', quantity: 2 }],
      other_treat_categories: ['cakes'],
      other_treats_description: 'Red velvet cake for 10',
    });
    expect(await handle('set_needed_on', { date: '2026-12-12' })).toMatchObject({ ok: false });
    expect(await handle('set_needed_on', { date: '2026-12-10' })).toMatchObject({ ok: true });
    await handle('set_customer', { name: 'Ada Obi', phone: '08031234567' });
    await handle('set_extras', { note_message: 'Happy birthday!', referral_code: 'qg2-fh' });

    const summary = (await handle('get_order_summary', {})) as Record<string, unknown>;
    expect(summary.total_naira).toBe(9000);
    expect(summary.missing).toEqual([]);

    expect(await handle('place_order', {})).toEqual({ ok: true, orderNumber: 'GB-TEST22' });
    expect(placed[0]?.referralCode).toBe('QG2FH');
    expect(getDraft().otherTreats).toBe('Red velvet cake for 10');
  });

  it('ignores products, categories and quantities that are not on the menu', async () => {
    const { handle, getDraft } = harness();
    await handle('update_order', {
      items: [
        { slug: 'gold-cake', quantity: 1 },
        { slug: 'cake-parfait', quantity: 0 },
        { slug: 'fruit-parfait', quantity: 500 },
      ],
      other_treat_categories: ['champagne'],
    });
    expect(getDraft().quantities).toEqual({});
    expect(getDraft().otherTreatCategories).toEqual([]);
    expect(await handle('delete_everything', {})).toMatchObject({ ok: false });
  });
});
