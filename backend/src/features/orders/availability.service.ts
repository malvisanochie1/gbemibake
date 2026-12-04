import { and, count, gte, lte, ne } from 'drizzle-orm';

import { db, type Transaction } from '../../db/client.js';
import { orders } from '../../db/schema.js';
import { addDays, businessToday, daysBetween } from '../../lib/business-time.js';
import { getSettings, type ShopSettings } from '../admin/settings.repository.js';

export interface Availability {
  isAcceptingOrders: boolean;
  minDate: string;
  maxDate: string;
  closedDates: string[];
  fullDates: string[];
}

export function bookingWindow(settings: ShopSettings, now = new Date()) {
  const today = businessToday(now);
  return {
    minDate: addDays(today, settings.minLeadDays),
    maxDate: addDays(today, settings.maxAdvanceDays),
  };
}

export async function countActiveOrdersByDate(
  fromDate: string,
  toDate: string,
  executor: Transaction | typeof db = db,
): Promise<Map<string, number>> {
  const rows = await executor
    .select({ neededOn: orders.neededOn, total: count() })
    .from(orders)
    .where(
      and(
        gte(orders.neededOn, fromDate),
        lte(orders.neededOn, toDate),
        ne(orders.status, 'cancelled'),
      ),
    )
    .groupBy(orders.neededOn);
  return new Map(rows.map((row) => [row.neededOn, Number(row.total)]));
}

export async function getAvailability(now = new Date()): Promise<Availability> {
  const settings = await getSettings();
  const { minDate, maxDate } = bookingWindow(settings, now);
  const counts = await countActiveOrdersByDate(minDate, maxDate);

  const fullDates = [...counts.entries()]
    .filter(([, total]) => total >= settings.dailyOrderLimit)
    .map(([date]) => date)
    .sort();
  const closedDates = settings.closedDates
    .filter((date) => daysBetween(minDate, date) >= 0 && daysBetween(date, maxDate) >= 0)
    .sort();

  return {
    isAcceptingOrders: settings.isAcceptingOrders,
    minDate,
    maxDate,
    closedDates,
    fullDates,
  };
}
