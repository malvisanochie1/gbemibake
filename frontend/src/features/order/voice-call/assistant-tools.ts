import type { Dispatch } from 'react';

import {
  isDateAvailable,
  previewPrice,
  STEPS,
  stepProblem,
  type DraftAction,
  type OrderDraft,
} from '@/features/order/order-draft';
import type { Catalog } from '@/lib/api/orders.api';

interface ToolContext {
  getDraft: () => OrderDraft;
  catalog: Catalog;
  dispatch: Dispatch<DraftAction>;
  goToPayment: () => void;
}

const text = (value: unknown, max: number) =>
  typeof value === 'string' ? value.trim().slice(0, max) : '';

/**
 * Answers the assistant's tool calls by editing the same order the customer
 * sees on screen. Every value is re-checked here and again on the server.
 */
export function createAssistantToolHandler({
  getDraft,
  catalog,
  dispatch,
  goToPayment,
}: ToolContext) {
  return async (name: string, args: Record<string, unknown>): Promise<unknown> => {
    switch (name) {
      case 'update_order': {
        const quantities: Record<string, number> = {};
        const items = Array.isArray(args.items) ? args.items : [];
        for (const item of items as { slug?: unknown; quantity?: unknown }[]) {
          const product = catalog.products.find((candidate) => candidate.slug === item.slug);
          const quantity = Math.round(Number(item.quantity));
          if (product && quantity >= 1 && quantity <= 50) quantities[product.slug] = quantity;
        }
        const categories = (
          Array.isArray(args.other_treat_categories) ? args.other_treat_categories : []
        ).filter((slug): slug is string =>
          catalog.requestCategories.some((category) => category.slug === slug),
        );
        dispatch({
          type: 'replaceTreats',
          quantities,
          categories,
          otherTreats: text(args.other_treats_description, 600) || undefined,
        });
        return { ok: true };
      }
      case 'set_needed_on': {
        const date = text(args.date, 10);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !isDateAvailable(date, catalog)) {
          return {
            ok: false,
            reason: 'That date is not available.',
            earliest: catalog.availability.minDate,
            latest: catalog.availability.maxDate,
            unavailable: [...catalog.availability.fullDates, ...catalog.availability.closedDates],
          };
        }
        dispatch({ type: 'update', patch: { neededOn: date } });
        return { ok: true, date };
      }
      case 'set_customer':
        dispatch({
          type: 'update',
          patch: { name: text(args.name, 60), phone: text(args.phone, 24) },
        });
        return { ok: true };
      case 'set_extras': {
        const patch: Partial<OrderDraft> = {};
        if (typeof args.note_message === 'string') patch.noteMessage = text(args.note_message, 240);
        if (typeof args.delivery_notes === 'string')
          patch.deliveryNotes = text(args.delivery_notes, 300);
        if (typeof args.referral_code === 'string') {
          patch.referralCode = text(args.referral_code, 12)
            .toUpperCase()
            .replace(/[^A-Z0-9]/g, '');
        }
        dispatch({ type: 'update', patch });
        return { ok: true };
      }
      case 'get_order_summary': {
        const draft = getDraft();
        const price = previewPrice(draft, catalog);
        const missing = STEPS.map((step) => stepProblem(step.id, draft, catalog)).filter(Boolean);
        return {
          items: price.lines.map((line) => ({ name: line.name, quantity: line.quantity })),
          other_treats: draft.otherTreats || null,
          subtotal_naira: price.subtotalKobo / 100,
          discount_naira: price.discountKobo / 100,
          total_naira: price.totalKobo / 100,
          other_treats_priced_later: price.hasOtherTreats,
          needed_on: draft.neededOn || null,
          name: draft.name || null,
          phone: draft.phone || null,
          note_message: draft.noteMessage || null,
          missing,
        };
      }
      case 'go_to_payment': {
        const draft = getDraft();
        const missing = STEPS.map((step) => stepProblem(step.id, draft, catalog)).filter(Boolean);
        if (missing.length) return { ok: false, missing };
        goToPayment();
        const total = previewPrice(draft, catalog).totalKobo;
        return {
          ok: true,
          total_naira: total / 100,
          next:
            total > 0
              ? 'The OPay transfer details are on screen. The order is placed when the customer taps "I\'ve made the transfer".'
              : 'Nothing has a fixed price. The customer taps "Place order" and Gbemi will message the price.',
        };
      }
      default:
        return { ok: false, error: 'Unknown tool' };
    }
  };
}
