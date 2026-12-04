import { and, asc, desc, eq, isNull, sql, type SQL } from 'drizzle-orm';

import type { OrderStatus } from '../../config/business.js';
import { db, type Transaction } from '../../db/client.js';
import { customers, orderItems, orders, orderStatusEvents, voiceNotes } from '../../db/schema.js';

type Executor = Transaction | typeof db;

export type OrderRow = typeof orders.$inferSelect;
export type NewOrderRow = typeof orders.$inferInsert;
export type NewOrderItemRow = Omit<typeof orderItems.$inferInsert, 'orderId'>;
export type CustomerRow = typeof customers.$inferSelect;

/** Serialises bookings for one date so two orders can't both take the last slot. */
export async function lockDate(tx: Transaction, isoDate: string): Promise<void> {
  await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${`needed_on:${isoDate}`}))`);
}

export async function findOrderByIdempotencyKey(key: string): Promise<OrderRow | undefined> {
  const [order] = await db.select().from(orders).where(eq(orders.idempotencyKey, key));
  return order;
}

export async function findCustomerByPhone(
  tx: Executor,
  phone: string,
): Promise<CustomerRow | undefined> {
  const [customer] = await tx.select().from(customers).where(eq(customers.phone, phone));
  return customer;
}

export async function findCustomerByReferralCode(
  code: string,
  executor: Executor = db,
): Promise<CustomerRow | undefined> {
  const [customer] = await executor
    .select()
    .from(customers)
    .where(eq(customers.referralCode, code));
  return customer;
}

export async function insertCustomer(
  tx: Transaction,
  values: typeof customers.$inferInsert,
): Promise<CustomerRow | undefined> {
  const [customer] = await tx.insert(customers).values(values).onConflictDoNothing().returning();
  return customer;
}

export async function updateCustomerName(tx: Transaction, id: string, name: string) {
  await tx.update(customers).set({ name }).where(eq(customers.id, id));
}

export async function insertOrder(
  tx: Transaction,
  values: NewOrderRow,
  items: NewOrderItemRow[],
): Promise<OrderRow | undefined> {
  const [order] = await tx.insert(orders).values(values).onConflictDoNothing().returning();
  if (!order) return undefined;

  if (items.length > 0) {
    await tx.insert(orderItems).values(items.map((item) => ({ ...item, orderId: order.id })));
  }
  await tx.insert(orderStatusEvents).values({ orderId: order.id, status: order.status });
  return order;
}

/** Attaches a fresh, unclaimed voice note; returns false if it can't be used. */
export async function claimVoiceNote(tx: Transaction, voiceNoteId: string): Promise<boolean> {
  const claimed = await tx
    .update(voiceNotes)
    .set({ attachedAt: sql`now()` })
    .where(
      and(
        eq(voiceNotes.id, voiceNoteId),
        isNull(voiceNotes.attachedAt),
        sql`${voiceNotes.createdAt} > now() - interval '1 day'`,
      ),
    )
    .returning({ id: voiceNotes.id });
  return claimed.length > 0;
}

export async function findOrderByTrackingHash(hash: string): Promise<OrderRow | undefined> {
  const [order] = await db.select().from(orders).where(eq(orders.trackingTokenHash, hash));
  return order;
}

export async function findOrderById(id: string): Promise<OrderRow | undefined> {
  const [order] = await db.select().from(orders).where(eq(orders.id, id));
  return order;
}

/** Records the customer's "I've made the transfer" once; later taps keep the first time. */
export async function markPaymentReported(id: string): Promise<Date | null> {
  const [row] = await db
    .update(orders)
    .set({
      paymentReportedAt: sql`coalesce(${orders.paymentReportedAt}, now())`,
      updatedAt: new Date(),
    })
    .where(eq(orders.id, id))
    .returning({ paymentReportedAt: orders.paymentReportedAt });
  return row?.paymentReportedAt ?? null;
}

export async function listOrderItems(orderId: string) {
  return db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, orderId))
    .orderBy(asc(orderItems.id));
}

export async function listStatusEvents(orderId: string) {
  return db
    .select({ status: orderStatusEvents.status, createdAt: orderStatusEvents.createdAt })
    .from(orderStatusEvents)
    .where(eq(orderStatusEvents.orderId, orderId))
    .orderBy(asc(orderStatusEvents.createdAt), asc(orderStatusEvents.id));
}

export async function updateOrderStatus(id: string, status: OrderStatus) {
  return db.transaction(async (tx) => {
    const [order] = await tx
      .update(orders)
      .set({ status, updatedAt: sql`now()` })
      .where(eq(orders.id, id))
      .returning();
    if (order) await tx.insert(orderStatusEvents).values({ orderId: id, status });
    return order;
  });
}

export async function setNotificationResult(
  id: string,
  status: 'sent' | 'failed' | 'skipped',
  error: string | null,
) {
  await db
    .update(orders)
    .set({ notificationStatus: status, notificationError: error })
    .where(eq(orders.id, id));
}

export interface OrderListFilter {
  status?: OrderStatus;
  neededOn?: string;
  search?: string;
  page: number;
  pageSize: number;
}

export async function listOrders(filter: OrderListFilter) {
  const conditions: SQL[] = [];
  if (filter.status) conditions.push(eq(orders.status, filter.status));
  if (filter.neededOn) conditions.push(eq(orders.neededOn, filter.neededOn));
  if (filter.search) {
    const pattern = `%${filter.search.replace(/[\\%_]/g, (match) => `\\${match}`)}%`;
    conditions.push(
      sql`(${orders.orderNumber} ILIKE ${pattern} OR ${orders.customerName} ILIKE ${pattern} OR ${orders.customerPhone} ILIKE ${pattern})`,
    );
  }
  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [rows, totals] = await Promise.all([
    db
      .select()
      .from(orders)
      .where(where)
      .orderBy(desc(orders.createdAt))
      .limit(filter.pageSize)
      .offset((filter.page - 1) * filter.pageSize),
    db
      .select({ total: sql<number>`count(*)::int` })
      .from(orders)
      .where(where),
  ]);
  return { rows, total: totals[0]?.total ?? 0 };
}

export async function findCustomerById(id: string): Promise<CustomerRow | undefined> {
  const [customer] = await db.select().from(customers).where(eq(customers.id, id));
  return customer;
}

export async function countReferralsByCustomer(customerId: string): Promise<number> {
  const [row] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(orders)
    .where(eq(orders.referredByCustomerId, customerId));
  return row?.total ?? 0;
}
