import { sql } from 'drizzle-orm';
import {
  boolean,
  customType,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

import { ORDER_STATUSES } from '../config/business.js';

const bytea = customType<{ data: Buffer }>({
  dataType: () => 'bytea',
});

const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();

export const orderStatus = pgEnum('order_status', ORDER_STATUSES);
export const notificationStatus = pgEnum('notification_status', [
  'pending',
  'sent',
  'failed',
  'skipped',
]);

export const customers = pgTable('customers', {
  id: uuid('id').primaryKey().defaultRandom(),
  phone: text('phone').notNull().unique(),
  name: text('name').notNull(),
  referralCode: text('referral_code').notNull().unique(),
  createdAt: createdAt(),
});

export const voiceNotes = pgTable(
  'voice_notes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    audio: bytea('audio').notNull(),
    mimeType: text('mime_type').notNull(),
    sizeBytes: integer('size_bytes').notNull(),
    durationSeconds: integer('duration_seconds').notNull(),
    transcript: text('transcript'),
    uploaderHash: text('uploader_hash').notNull(),
    attachedAt: timestamp('attached_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  (table) => [index('voice_notes_created_at_idx').on(table.createdAt)],
);

export const orders = pgTable(
  'orders',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orderNumber: text('order_number').notNull().unique(),
    trackingTokenHash: text('tracking_token_hash').notNull().unique(),
    idempotencyKey: uuid('idempotency_key').notNull().unique(),
    customerId: uuid('customer_id')
      .notNull()
      .references(() => customers.id),
    customerName: text('customer_name').notNull(),
    customerPhone: text('customer_phone').notNull(),
    neededOn: date('needed_on', { mode: 'string' }).notNull(),
    deliveryNotes: text('delivery_notes'),
    otherTreats: text('other_treats'),
    otherTreatCategories: text('other_treat_categories')
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    noteMessage: text('note_message'),
    voiceNoteId: uuid('voice_note_id').references(() => voiceNotes.id, { onDelete: 'set null' }),
    voiceTranscript: text('voice_transcript'),
    referredByCustomerId: uuid('referred_by_customer_id').references(() => customers.id),
    status: orderStatus('status').notNull().default('received'),
    subtotalKobo: integer('subtotal_kobo').notNull(),
    discountKobo: integer('discount_kobo').notNull(),
    totalKobo: integer('total_kobo').notNull(),
    promoApplied: boolean('promo_applied').notNull(),
    notificationStatus: notificationStatus('notification_status').notNull().default('pending'),
    notificationError: text('notification_error'),
    /** When the customer said they sent the bank transfer. Gbemi confirms it. */
    paymentReportedAt: timestamp('payment_reported_at', { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('orders_needed_on_idx').on(table.neededOn),
    index('orders_created_at_idx').on(table.createdAt),
    index('orders_status_idx').on(table.status),
  ],
);

export const orderItems = pgTable('order_items', {
  id: serial('id').primaryKey(),
  orderId: uuid('order_id')
    .notNull()
    .references(() => orders.id, { onDelete: 'cascade' }),
  productSlug: text('product_slug').notNull(),
  productName: text('product_name').notNull(),
  unitPriceKobo: integer('unit_price_kobo').notNull(),
  quantity: integer('quantity').notNull(),
  lineTotalKobo: integer('line_total_kobo').notNull(),
});

export const orderStatusEvents = pgTable('order_status_events', {
  id: serial('id').primaryKey(),
  orderId: uuid('order_id')
    .notNull()
    .references(() => orders.id, { onDelete: 'cascade' }),
  status: orderStatus('status').notNull(),
  createdAt: createdAt(),
});

/** One row (id = 1) of settings the owner controls from the orders page. */
export const shopSettings = pgTable('shop_settings', {
  id: integer('id').primaryKey().default(1),
  isAcceptingOrders: boolean('is_accepting_orders').notNull().default(true),
  dailyOrderLimit: integer('daily_order_limit').notNull().default(15),
  minLeadDays: integer('min_lead_days').notNull().default(1),
  maxAdvanceDays: integer('max_advance_days').notNull().default(60),
  closedDates: date('closed_dates', { mode: 'string' })
    .array()
    .notNull()
    .default(sql`'{}'::date[]`),
  adminSessionVersion: integer('admin_session_version').notNull().default(1),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const rateLimits = pgTable('rate_limits', {
  key: text('key').primaryKey(),
  windowStartedAt: timestamp('window_started_at', { withTimezone: true }).notNull(),
  hits: integer('hits').notNull(),
});

export const auditLog = pgTable(
  'audit_log',
  {
    id: serial('id').primaryKey(),
    actor: text('actor').notNull(),
    action: text('action').notNull(),
    target: text('target'),
    details: jsonb('details'),
    createdAt: createdAt(),
  },
  (table) => [index('audit_log_created_at_idx').on(table.createdAt)],
);
