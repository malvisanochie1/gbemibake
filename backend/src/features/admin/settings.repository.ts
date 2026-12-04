import { eq, sql } from 'drizzle-orm';

import { db, type Transaction } from '../../db/client.js';
import { shopSettings } from '../../db/schema.js';

export type ShopSettings = typeof shopSettings.$inferSelect;
export type ShopSettingsUpdate = Partial<
  Pick<
    ShopSettings,
    'isAcceptingOrders' | 'dailyOrderLimit' | 'minLeadDays' | 'maxAdvanceDays' | 'closedDates'
  >
>;

export async function getSettings(executor: Transaction | typeof db = db): Promise<ShopSettings> {
  await executor.insert(shopSettings).values({ id: 1 }).onConflictDoNothing();
  const [settings] = await executor.select().from(shopSettings).where(eq(shopSettings.id, 1));
  if (!settings) throw new Error('Shop settings row is missing.');
  return settings;
}

export async function updateSettings(update: ShopSettingsUpdate): Promise<ShopSettings> {
  await getSettings();
  const [settings] = await db
    .update(shopSettings)
    .set({ ...update, updatedAt: sql`now()` })
    .where(eq(shopSettings.id, 1))
    .returning();
  if (!settings) throw new Error('Shop settings row is missing.');
  return settings;
}

export async function bumpAdminSessionVersion(): Promise<number> {
  await getSettings();
  const [settings] = await db
    .update(shopSettings)
    .set({ adminSessionVersion: sql`${shopSettings.adminSessionVersion} + 1` })
    .where(eq(shopSettings.id, 1))
    .returning({ version: shopSettings.adminSessionVersion });
  return settings?.version ?? 1;
}
