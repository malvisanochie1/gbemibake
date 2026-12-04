import { createHmac } from 'node:crypto';

import { env } from '../../config/env.js';
import { db, type Transaction } from '../../db/client.js';
import { daysBetween } from '../../lib/business-time.js';
import { randomCode, sha256 } from '../../lib/crypto.js';
import { badRequest, conflict, HttpError, notFound } from '../../lib/http-error.js';
import { normalisePhone } from '../../lib/phone.js';
import { getSettings } from '../admin/settings.repository.js';
import { bookingWindow, countActiveOrdersByDate } from './availability.service.js';
import { priceOrder } from './order-pricing.js';
import {
  claimVoiceNote,
  findCustomerById,
  findCustomerByPhone,
  findCustomerByReferralCode,
  findOrderByIdempotencyKey,
  findOrderByTrackingHash,
  insertCustomer,
  insertOrder,
  listOrderItems,
  listStatusEvents,
  lockDate,
  markPaymentReported,
  updateCustomerName,
  type CustomerRow,
  type OrderRow,
} from './orders.repository.js';
import type { CreateOrderInput } from './orders.schema.js';

const MAX_CODE_ATTEMPTS = 5;

export interface PlacedOrder {
  order: OrderRow;
  trackingToken: string;
  referralCode: string;
  isReplay: boolean;
}

/**
 * Derived from the order id, so a retried request can be answered with the
 * same link without ever storing the token itself (only its hash).
 */
export function trackingTokenFor(orderId: string): string {
  return createHmac('sha256', env.SIGNING_SECRET)
    .update(`tracking:${orderId}`)
    .digest('base64url')
    .slice(0, 32);
}

export async function placeOrder(input: CreateOrderInput, now = new Date()): Promise<PlacedOrder> {
  const replay = await findOrderByIdempotencyKey(input.idempotencyKey);
  if (replay) return replayResult(replay);

  const phone = normalisePhone(input.customer.phone);
  if (!phone) {
    throw badRequest('invalid_phone', 'Please enter a valid phone number.', {
      fields: ['customer.phone'],
    });
  }

  const pricing = priceOrder(input.items, now);

  const created = await db.transaction(async (tx) => {
    await lockDate(tx, input.neededOn);

    const settings = await getSettings(tx);
    if (!settings.isAcceptingOrders) {
      throw conflict('not_accepting', 'Orders are paused for now. Please check back soon.');
    }
    const { minDate, maxDate } = bookingWindow(settings, now);
    if (daysBetween(minDate, input.neededOn) < 0 || daysBetween(input.neededOn, maxDate) < 0) {
      throw badRequest('date_out_of_range', 'Please pick a date from the calendar.', {
        fields: ['neededOn'],
      });
    }
    if (settings.closedDates.includes(input.neededOn)) {
      throw conflict('date_closed', 'We are closed on that day. Please pick another date.');
    }
    const booked = await countActiveOrdersByDate(input.neededOn, input.neededOn, tx);
    if ((booked.get(input.neededOn) ?? 0) >= settings.dailyOrderLimit) {
      throw conflict('date_full', 'That day just filled up. Please pick another date.');
    }

    const customer = await upsertCustomer(tx, phone, input.customer.name);

    let referredByCustomerId: string | null = null;
    if (input.referralCode) {
      const referrer = await findCustomerByReferralCode(input.referralCode, tx);
      if (!referrer) {
        throw badRequest('invalid_referral', "We couldn't find that referral code.", {
          fields: ['referralCode'],
        });
      }
      if (referrer.id !== customer.id) referredByCustomerId = referrer.id;
    }

    let voiceNoteId: string | null = null;
    if (input.voiceNoteId) {
      const isClaimed = await claimVoiceNote(tx, input.voiceNoteId);
      if (!isClaimed) {
        throw badRequest('invalid_voice_note', 'Please record your voice note again.', {
          fields: ['voiceNoteId'],
        });
      }
      voiceNoteId = input.voiceNoteId;
    }

    for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt += 1) {
      const orderId = crypto.randomUUID();
      const order = await insertOrder(
        tx,
        {
          id: orderId,
          orderNumber: `GB-${randomCode(6)}`,
          trackingTokenHash: sha256(trackingTokenFor(orderId)),
          idempotencyKey: input.idempotencyKey,
          customerId: customer.id,
          customerName: input.customer.name,
          customerPhone: phone,
          neededOn: input.neededOn,
          deliveryNotes: input.deliveryNotes ?? null,
          otherTreats: input.otherTreats ?? null,
          otherTreatCategories: input.otherTreatCategories,
          noteMessage: input.noteMessage ?? null,
          voiceNoteId,
          voiceTranscript: voiceNoteId ? (input.voiceTranscript ?? null) : null,
          referredByCustomerId,
          subtotalKobo: pricing.subtotalKobo,
          discountKobo: pricing.discountKobo,
          totalKobo: pricing.totalKobo,
          promoApplied: pricing.promoApplied,
          paymentReportedAt: input.paymentSent ? new Date() : null,
        },
        pricing.lines.map((line) => ({
          productSlug: line.slug,
          productName: line.name,
          unitPriceKobo: line.unitPriceKobo,
          quantity: line.quantity,
          lineTotalKobo: line.lineTotalKobo,
        })),
      );
      if (order) return { order, customer };
    }
    throw new Error('Could not allocate a unique order number.');
  });

  return {
    order: created.order,
    trackingToken: trackingTokenFor(created.order.id),
    referralCode: created.customer.referralCode,
    isReplay: false,
  };
}

async function replayResult(order: OrderRow): Promise<PlacedOrder> {
  const customer = await findCustomerById(order.customerId);
  return {
    order,
    trackingToken: trackingTokenFor(order.id),
    referralCode: customer?.referralCode ?? '',
    isReplay: true,
  };
}

async function upsertCustomer(tx: Transaction, phone: string, name: string): Promise<CustomerRow> {
  const existing = await findCustomerByPhone(tx, phone);
  if (existing) {
    if (existing.name !== name) await updateCustomerName(tx, existing.id, name);
    return { ...existing, name };
  }
  for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt += 1) {
    const customer = await insertCustomer(tx, { phone, name, referralCode: randomCode(6) });
    if (customer) return customer;
    const raced = await findCustomerByPhone(tx, phone);
    if (raced) return raced;
  }
  throw new HttpError(500, 'server_error', 'Something went wrong. Please try again.');
}

/** Cakes, pies, doughnuts and snacks are baked; parfaits are assembled. */
export function isBakedOrder(order: Pick<OrderRow, 'otherTreatCategories' | 'otherTreats'>) {
  return order.otherTreatCategories.length > 0 || Boolean(order.otherTreats);
}

export async function reportPayment(token: string) {
  const order = await findOrderByTrackingHash(sha256(token));
  if (!order) throw notFound("We couldn't find that order.");
  const paymentReportedAt = await markPaymentReported(order.id);
  return { paymentReportedAt: paymentReportedAt?.toISOString() ?? null };
}

export async function getTrackedOrder(token: string) {
  const order = await findOrderByTrackingHash(sha256(token));
  if (!order) throw notFound("We couldn't find that order.");

  const [items, events] = await Promise.all([listOrderItems(order.id), listStatusEvents(order.id)]);

  return {
    orderNumber: order.orderNumber,
    firstName: order.customerName.split(' ')[0] ?? order.customerName,
    status: order.status,
    neededOn: order.neededOn,
    items: items.map((item) => ({
      name: item.productName,
      quantity: item.quantity,
      lineTotalKobo: item.lineTotalKobo,
    })),
    otherTreats: order.otherTreats,
    noteMessage: order.noteMessage,
    subtotalKobo: order.subtotalKobo,
    discountKobo: order.discountKobo,
    totalKobo: order.totalKobo,
    promoApplied: order.promoApplied,
    hasOtherTreats: Boolean(order.otherTreats),
    isBaked: isBakedOrder(order),
    paymentReportedAt: order.paymentReportedAt?.toISOString() ?? null,
    history: events.map((event) => ({
      status: event.status,
      at: event.createdAt.toISOString(),
    })),
    createdAt: order.createdAt.toISOString(),
  };
}

export async function getReferrer(code: string) {
  const referrer = await findCustomerByReferralCode(code);
  if (!referrer) throw notFound("We couldn't find that referral code.");
  return { firstName: referrer.name.split(' ')[0] ?? referrer.name };
}
