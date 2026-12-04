import type { OrderStatus } from '../../config/business.js';
import { addDays, businessToday } from '../../lib/business-time.js';
import { notFound } from '../../lib/http-error.js';
import { countActiveOrdersByDate } from '../orders/availability.service.js';
import {
  countReferralsByCustomer,
  findCustomerById,
  findOrderById,
  listOrderItems,
  listOrders,
  listStatusEvents,
  updateOrderStatus,
  type OrderListFilter,
  type OrderRow,
} from '../orders/orders.repository.js';
import { isBakedOrder, trackingTokenFor } from '../orders/orders.service.js';
import { voiceNoteListenUrl } from '../voice-notes/voice-notes.links.js';
import { recordAudit } from './audit.repository.js';
import { getSettings, updateSettings, type ShopSettingsUpdate } from './settings.repository.js';

function summarise(order: OrderRow) {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    neededOn: order.neededOn,
    status: order.status,
    totalKobo: order.totalKobo,
    hasOtherTreats: Boolean(order.otherTreats),
    hasVoiceNote: Boolean(order.voiceNoteId),
    isReferred: Boolean(order.referredByCustomerId),
    notificationStatus: order.notificationStatus,
    isBaked: isBakedOrder(order),
    paymentReportedAt: order.paymentReportedAt?.toISOString() ?? null,
    createdAt: order.createdAt.toISOString(),
  };
}

export async function getOrdersPage(filter: OrderListFilter) {
  const { rows, total } = await listOrders(filter);
  return {
    orders: rows.map(summarise),
    page: filter.page,
    pageSize: filter.pageSize,
    total,
  };
}

export async function getOrderDetail(id: string) {
  const order = await findOrderById(id);
  if (!order) throw notFound("We couldn't find that order.");

  const [items, history, referrer, customer] = await Promise.all([
    listOrderItems(order.id),
    listStatusEvents(order.id),
    order.referredByCustomerId ? findCustomerById(order.referredByCustomerId) : undefined,
    findCustomerById(order.customerId),
  ]);
  const referralsMade = customer ? await countReferralsByCustomer(customer.id) : 0;

  return {
    ...summarise(order),
    deliveryNotes: order.deliveryNotes,
    otherTreatCategories: order.otherTreatCategories,
    otherTreats: order.otherTreats,
    noteMessage: order.noteMessage,
    voiceNoteUrl: order.voiceNoteId ? voiceNoteListenUrl(order.voiceNoteId) : null,
    voiceTranscript: order.voiceTranscript,
    subtotalKobo: order.subtotalKobo,
    discountKobo: order.discountKobo,
    promoApplied: order.promoApplied,
    notificationError: order.notificationError,
    items: items.map((item) => ({
      name: item.productName,
      quantity: item.quantity,
      unitPriceKobo: item.unitPriceKobo,
      lineTotalKobo: item.lineTotalKobo,
    })),
    history: history.map((event) => ({ status: event.status, at: event.createdAt.toISOString() })),
    referrer: referrer ? { name: referrer.name, phone: referrer.phone } : null,
    customer: customer ? { referralCode: customer.referralCode, referralsMade } : null,
    trackingToken: trackingTokenFor(order.id),
  };
}

export async function changeOrderStatus(id: string, status: OrderStatus) {
  const order = await updateOrderStatus(id, status);
  if (!order) throw notFound("We couldn't find that order.");
  await recordAudit('order.status', order.orderNumber, { status });
  return getOrderDetail(id);
}

/** Orders booked per day for the next two weeks, for the owner's planning strip. */
export async function getOverview(now = new Date()) {
  const today = businessToday(now);
  const until = addDays(today, 13);
  const [settings, counts] = await Promise.all([
    getSettings(),
    countActiveOrdersByDate(today, until),
  ]);
  const days = Array.from({ length: 14 }, (_, index) => {
    const date = addDays(today, index);
    return {
      date,
      orders: counts.get(date) ?? 0,
      isClosed: settings.closedDates.includes(date),
    };
  });
  return { today, dailyOrderLimit: settings.dailyOrderLimit, days };
}

export async function readSettings() {
  const settings = await getSettings();
  return {
    isAcceptingOrders: settings.isAcceptingOrders,
    dailyOrderLimit: settings.dailyOrderLimit,
    minLeadDays: settings.minLeadDays,
    maxAdvanceDays: settings.maxAdvanceDays,
    closedDates: [...settings.closedDates].sort(),
  };
}

export async function saveSettings(update: ShopSettingsUpdate) {
  const current = await getSettings();
  const minLeadDays = update.minLeadDays ?? current.minLeadDays;
  const maxAdvanceDays = update.maxAdvanceDays ?? current.maxAdvanceDays;
  if (minLeadDays >= maxAdvanceDays) {
    update = { ...update, maxAdvanceDays: minLeadDays + 1 };
  }
  if (update.closedDates) {
    const today = businessToday();
    update = {
      ...update,
      closedDates: [...new Set(update.closedDates)].filter((date) => date >= today).sort(),
    };
  }
  await updateSettings(update);
  await recordAudit('settings.update', null, update);
  return readSettings();
}
