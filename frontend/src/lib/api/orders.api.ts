import { z } from 'zod';

import { ApiError, apiRequest } from '@/lib/api/http';
import { isOwnerDevice, markOwnerDevice } from '@/lib/utils/owner-device';

const statusSchema = z.enum([
  'received',
  'confirmed',
  'preparing',
  'ready',
  'delivered',
  'cancelled',
]);
export type OrderStatus = z.infer<typeof statusSchema>;

const catalogSchema = z.object({
  products: z.array(z.object({ slug: z.string(), name: z.string(), unitPriceKobo: z.number() })),
  requestCategories: z.array(z.object({ slug: z.string(), name: z.string() })),
  promo: z.object({
    title: z.string(),
    discountPercent: z.number(),
    endsAt: z.string(),
    isActive: z.boolean(),
  }),
  extraTreats: z.array(z.string()),
  availability: z.object({
    isAcceptingOrders: z.boolean(),
    minDate: z.string(),
    maxDate: z.string(),
    closedDates: z.array(z.string()),
    fullDates: z.array(z.string()),
  }),
  voiceNotes: z.object({ maxSeconds: z.number(), isTranscriptionEnabled: z.boolean() }),
  voiceCall: z.object({ isEnabled: z.boolean(), maxSeconds: z.number() }),
  isHumanCheckRequired: z.boolean(),
});
export type Catalog = z.infer<typeof catalogSchema>;

const placedOrderSchema = z.object({
  orderNumber: z.string(),
  trackingToken: z.string(),
  referralCode: z.string(),
  neededOn: z.string().optional(),
  totalKobo: z.number().optional(),
  hasOtherTreats: z.boolean().optional(),
});
export type PlacedOrder = z.infer<typeof placedOrderSchema>;

const trackedOrderSchema = z.object({
  orderNumber: z.string(),
  firstName: z.string(),
  status: statusSchema,
  neededOn: z.string(),
  items: z.array(z.object({ name: z.string(), quantity: z.number(), lineTotalKobo: z.number() })),
  otherTreats: z.string().nullable(),
  noteMessage: z.string().nullable(),
  subtotalKobo: z.number(),
  discountKobo: z.number(),
  totalKobo: z.number(),
  promoApplied: z.boolean(),
  hasOtherTreats: z.boolean(),
  isBaked: z.boolean(),
  paymentReportedAt: z.string().nullable(),
  history: z.array(z.object({ status: statusSchema, at: z.string() })),
  createdAt: z.string(),
});
export type TrackedOrder = z.infer<typeof trackedOrderSchema>;

export interface OrderRequest {
  idempotencyKey: string;
  items: { slug: string; quantity: number }[];
  otherTreatCategories: string[];
  otherTreats?: string;
  customer: { name: string; phone: string };
  neededOn: string;
  deliveryNotes?: string;
  noteMessage?: string;
  referralCode?: string;
  voiceNoteId?: string;
  voiceTranscript?: string;
  humanCheckToken?: string;
  paymentSent?: boolean;
  website?: string;
}

export const fetchCatalog = () => apiRequest('/api/catalog', catalogSchema);

export const submitOrder = (order: OrderRequest) =>
  apiRequest('/api/orders', placedOrderSchema, { method: 'POST', body: order, timeoutMs: 30_000 });

export const fetchTrackedOrder = (token: string) =>
  apiRequest(`/api/orders/track/${encodeURIComponent(token)}`, trackedOrderSchema);

export const reportPaymentSent = (token: string) =>
  apiRequest(
    `/api/orders/track/${encodeURIComponent(token)}/payment-sent`,
    z.object({ paymentReportedAt: z.string().nullable() }),
    { method: 'POST' },
  );

export const fetchReferrer = (code: string) =>
  apiRequest(`/api/referrals/${encodeURIComponent(code)}`, z.object({ firstName: z.string() }));

export const uploadVoiceNote = (audio: Blob, durationSeconds: number) =>
  apiRequest('/api/voice-notes', z.object({ id: z.string(), transcript: z.string().nullable() }), {
    method: 'POST',
    rawBody: audio,
    headers: {
      'Content-Type': audio.type || 'application/octet-stream',
      'X-Duration-Seconds': String(Math.round(durationSeconds)),
    },
    timeoutMs: 45_000,
  });

const voiceSessionSchema = z.object({
  token: z.string(),
  setup: z.record(z.string(), z.unknown()),
  voice: z.string(),
  maxCallSeconds: z.number(),
});
export type VoiceSession = z.infer<typeof voiceSessionSchema>;

/**
 * Customers use the public route. On the owner's own browser the call goes
 * through the signed-in route instead, which has no limits and explains any
 * failure; if that session has expired, it falls back to the public route.
 */
export async function startVoiceCallSession({ useFallbackVoice = false } = {}) {
  const query = useFallbackVoice ? '?voice=fallback' : '';
  if (isOwnerDevice()) {
    try {
      return await apiRequest(`/api/admin/voice-call/session${query}`, voiceSessionSchema, {
        method: 'POST',
        via: 'admin',
      });
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 401)) throw error;
      markOwnerDevice(false);
    }
  }
  return apiRequest(`/api/voice-call/session${query}`, voiceSessionSchema, { method: 'POST' });
}
