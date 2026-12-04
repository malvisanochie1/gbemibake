import { z } from 'zod';

import { ApiError, apiRequest } from '@/lib/api/http';
import { markOwnerDevice } from '@/lib/utils/owner-device';

const statusSchema = z.enum([
  'received',
  'confirmed',
  'preparing',
  'ready',
  'delivered',
  'cancelled',
]);

const orderSummarySchema = z.object({
  id: z.string(),
  orderNumber: z.string(),
  customerName: z.string(),
  customerPhone: z.string(),
  neededOn: z.string(),
  status: statusSchema,
  totalKobo: z.number(),
  hasOtherTreats: z.boolean(),
  hasVoiceNote: z.boolean(),
  isReferred: z.boolean(),
  notificationStatus: z.enum(['pending', 'sent', 'failed', 'skipped']),
  isBaked: z.boolean(),
  paymentReportedAt: z.string().nullable(),
  createdAt: z.string(),
});
export type AdminOrderSummary = z.infer<typeof orderSummarySchema>;

const orderDetailSchema = orderSummarySchema.extend({
  deliveryNotes: z.string().nullable(),
  otherTreatCategories: z.array(z.string()),
  otherTreats: z.string().nullable(),
  noteMessage: z.string().nullable(),
  voiceNoteUrl: z.string().nullable(),
  voiceTranscript: z.string().nullable(),
  subtotalKobo: z.number(),
  discountKobo: z.number(),
  promoApplied: z.boolean(),
  notificationError: z.string().nullable(),
  items: z.array(
    z.object({
      name: z.string(),
      quantity: z.number(),
      unitPriceKobo: z.number(),
      lineTotalKobo: z.number(),
    }),
  ),
  history: z.array(z.object({ status: statusSchema, at: z.string() })),
  referrer: z.object({ name: z.string(), phone: z.string() }).nullable(),
  customer: z.object({ referralCode: z.string(), referralsMade: z.number() }).nullable(),
  trackingToken: z.string(),
});
export type AdminOrderDetail = z.infer<typeof orderDetailSchema>;

const settingsSchema = z.object({
  isAcceptingOrders: z.boolean(),
  dailyOrderLimit: z.number(),
  minLeadDays: z.number(),
  maxAdvanceDays: z.number(),
  closedDates: z.array(z.string()),
});
export type ShopSettings = z.infer<typeof settingsSchema>;

const overviewSchema = z.object({
  today: z.string(),
  dailyOrderLimit: z.number(),
  days: z.array(z.object({ date: z.string(), orders: z.number(), isClosed: z.boolean() })),
});
export type AdminOverview = z.infer<typeof overviewSchema>;

const sessionSchema = z.object({
  isSignedIn: z.boolean(),
  whatsappAlerts: z.string().optional(),
});

const admin = { via: 'admin' as const };

export const fetchAdminSession = async () => {
  try {
    const session = await apiRequest('/api/admin/session', sessionSchema, admin);
    markOwnerDevice(true);
    return session;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) markOwnerDevice(false);
    throw error;
  }
};

export const signIn = (password: string) =>
  apiRequest('/api/admin/session', sessionSchema, { ...admin, method: 'POST', body: { password } });

export const signOut = () => {
  markOwnerDevice(false);
  return apiRequest('/api/admin/session', sessionSchema, { ...admin, method: 'DELETE' });
};

export interface OrderQuery {
  status?: string;
  neededOn?: string;
  search?: string;
  page?: number;
}

export const fetchAdminOrders = (query: OrderQuery) => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== '') params.set(key, String(value));
  }
  return apiRequest(
    `/api/admin/orders?${params.toString()}`,
    z.object({
      orders: z.array(orderSummarySchema),
      page: z.number(),
      pageSize: z.number(),
      total: z.number(),
    }),
    admin,
  );
};

export const fetchAdminOrder = (id: string) =>
  apiRequest(`/api/admin/orders/${encodeURIComponent(id)}`, orderDetailSchema, admin);

export const updateAdminOrderStatus = (id: string, status: string) =>
  apiRequest(`/api/admin/orders/${encodeURIComponent(id)}/status`, orderDetailSchema, {
    ...admin,
    method: 'PATCH',
    body: { status },
  });

export const resendOrderAlert = (id: string) =>
  apiRequest(`/api/admin/orders/${encodeURIComponent(id)}/resend-alert`, orderDetailSchema, {
    ...admin,
    method: 'POST',
  });

export const fetchOverview = () => apiRequest('/api/admin/overview', overviewSchema, admin);

export const fetchSettings = () => apiRequest('/api/admin/settings', settingsSchema, admin);

export const saveSettings = (settings: Partial<ShopSettings>) =>
  apiRequest('/api/admin/settings', settingsSchema, { ...admin, method: 'PUT', body: settings });
