import { z } from 'zod';

import { ORDER_STATUSES } from '../../config/business.js';
import { isValidIsoDate } from '../../lib/business-time.js';

const isoDate = z.string().refine(isValidIsoDate, 'Invalid date');

export const loginSchema = z.strictObject({ password: z.string().min(1).max(200) });

export const listOrdersQuerySchema = z.object({
  status: z.enum(ORDER_STATUSES).optional(),
  neededOn: isoDate.optional(),
  search: z.string().trim().max(60).optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

export const updateStatusSchema = z.strictObject({ status: z.enum(ORDER_STATUSES) });

export const updateSettingsSchema = z
  .strictObject({
    isAcceptingOrders: z.boolean(),
    dailyOrderLimit: z.number().int().min(1).max(500),
    minLeadDays: z.number().int().min(0).max(30),
    maxAdvanceDays: z.number().int().min(1).max(365),
    closedDates: z.array(isoDate).max(120),
  })
  .partial()
  .refine(
    (settings) =>
      settings.minLeadDays === undefined ||
      settings.maxAdvanceDays === undefined ||
      settings.minLeadDays < settings.maxAdvanceDays,
    { message: 'The earliest day must come before the latest day.', path: ['minLeadDays'] },
  );
