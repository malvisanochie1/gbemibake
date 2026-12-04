import type { Catalog, OrderRequest } from '@/lib/api/orders.api';

export interface OrderDraft {
  quantities: Record<string, number>;
  otherTreatCategories: string[];
  otherTreats: string;
  neededOn: string;
  name: string;
  phone: string;
  deliveryNotes: string;
  noteMessage: string;
  referralCode: string;
  voiceNoteId: string;
  voiceTranscript: string;
  website: string;
}

export const EMPTY_DRAFT: OrderDraft = {
  quantities: {},
  otherTreatCategories: [],
  otherTreats: '',
  neededOn: '',
  name: '',
  phone: '',
  deliveryNotes: '',
  noteMessage: '',
  referralCode: '',
  voiceNoteId: '',
  voiceTranscript: '',
  website: '',
};

export const MAX_QUANTITY = 50;

export type DraftAction =
  | { type: 'setQuantity'; slug: string; quantity: number }
  | { type: 'toggleCategory'; slug: string }
  | {
      type: 'replaceTreats';
      quantities: Record<string, number>;
      categories: string[];
      otherTreats?: string;
    }
  | { type: 'update'; patch: Partial<OrderDraft> }
  | { type: 'reset'; draft?: OrderDraft };

export function draftReducer(draft: OrderDraft, action: DraftAction): OrderDraft {
  switch (action.type) {
    case 'setQuantity': {
      const quantity = Math.max(0, Math.min(MAX_QUANTITY, Math.round(action.quantity)));
      const quantities = { ...draft.quantities };
      if (quantity === 0) delete quantities[action.slug];
      else quantities[action.slug] = quantity;
      return { ...draft, quantities };
    }
    case 'toggleCategory': {
      const isSelected = draft.otherTreatCategories.includes(action.slug);
      return {
        ...draft,
        otherTreatCategories: isSelected
          ? draft.otherTreatCategories.filter((slug) => slug !== action.slug)
          : [...draft.otherTreatCategories, action.slug],
      };
    }
    case 'replaceTreats':
      return {
        ...draft,
        quantities: action.quantities,
        otherTreatCategories: action.categories,
        otherTreats: action.otherTreats ?? draft.otherTreats,
      };
    case 'update':
      return { ...draft, ...action.patch };
    case 'reset':
      return action.draft ?? EMPTY_DRAFT;
  }
}

export interface PricePreview {
  lines: { slug: string; name: string; quantity: number; lineTotalKobo: number }[];
  subtotalKobo: number;
  discountKobo: number;
  totalKobo: number;
  hasOtherTreats: boolean;
}

/** Display only: the server recalculates every price when the order is placed. */
export function previewPrice(draft: OrderDraft, catalog: Catalog): PricePreview {
  const lines = catalog.products
    .filter((product) => (draft.quantities[product.slug] ?? 0) > 0)
    .map((product) => {
      const quantity = draft.quantities[product.slug] ?? 0;
      return {
        slug: product.slug,
        name: product.name,
        quantity,
        lineTotalKobo: product.unitPriceKobo * quantity,
      };
    });
  const subtotalKobo = lines.reduce((sum, line) => sum + line.lineTotalKobo, 0);
  const discountKobo = catalog.promo.isActive
    ? Math.floor((subtotalKobo * catalog.promo.discountPercent) / 100)
    : 0;
  return {
    lines,
    subtotalKobo,
    discountKobo,
    totalKobo: subtotalKobo - discountKobo,
    hasOtherTreats: draft.otherTreatCategories.length > 0 || draft.otherTreats.trim() !== '',
  };
}

export type StepId = 'treats' | 'date' | 'details' | 'review' | 'payment';

export const STEPS: { id: StepId; label: string }[] = [
  { id: 'treats', label: 'Treats' },
  { id: 'date', label: 'Date' },
  { id: 'details', label: 'Details' },
  { id: 'review', label: 'Review' },
  { id: 'payment', label: 'Payment' },
];

const NIGERIAN_OR_INTERNATIONAL_PHONE = /^(\+?\d[\d\s().-]{6,20})$/;

/** The first problem with a step, in plain words, or null when it's complete. */
export function stepProblem(step: StepId, draft: OrderDraft, catalog: Catalog): string | null {
  switch (step) {
    case 'treats': {
      const hasPriced = Object.values(draft.quantities).some((quantity) => quantity > 0);
      const hasCategories = draft.otherTreatCategories.length > 0;
      if (!hasPriced && !hasCategories && !draft.otherTreats.trim()) {
        return 'Choose at least one treat.';
      }
      if (hasCategories && draft.otherTreats.trim().length < 3) {
        return 'Tell us a little about the other treats you want.';
      }
      return null;
    }
    case 'date':
      if (!draft.neededOn) return 'Pick the day you need your order.';
      if (!isDateAvailable(draft.neededOn, catalog))
        return 'That day is not available. Please pick another.';
      return null;
    case 'details':
      if (draft.name.trim().length < 2) return 'Please enter your name.';
      if (!NIGERIAN_OR_INTERNATIONAL_PHONE.test(draft.phone.trim())) {
        return 'Please enter a phone number we can reach you on.';
      }
      return null;
    case 'review':
    case 'payment':
      return null;
  }
}

export function isDateAvailable(isoDate: string, catalog: Catalog): boolean {
  const { minDate, maxDate, closedDates, fullDates } = catalog.availability;
  return (
    isoDate >= minDate &&
    isoDate <= maxDate &&
    !closedDates.includes(isoDate) &&
    !fullDates.includes(isoDate)
  );
}

const optional = (value: string) => (value.trim() ? value.trim() : undefined);

export function toOrderRequest(
  draft: OrderDraft,
  idempotencyKey: string,
  humanCheckToken?: string,
  paymentSent = false,
): OrderRequest {
  return {
    idempotencyKey,
    items: Object.entries(draft.quantities)
      .filter(([, quantity]) => quantity > 0)
      .map(([slug, quantity]) => ({ slug, quantity })),
    otherTreatCategories: draft.otherTreatCategories,
    otherTreats: optional(draft.otherTreats),
    customer: { name: draft.name.trim(), phone: draft.phone.trim() },
    neededOn: draft.neededOn,
    deliveryNotes: optional(draft.deliveryNotes),
    noteMessage: optional(draft.noteMessage),
    referralCode: optional(draft.referralCode.toUpperCase()),
    voiceNoteId: optional(draft.voiceNoteId),
    voiceTranscript: draft.voiceNoteId ? optional(draft.voiceTranscript) : undefined,
    humanCheckToken,
    paymentSent: paymentSent || undefined,
    website: optional(draft.website),
  };
}
