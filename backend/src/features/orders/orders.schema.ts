import { z } from 'zod';

import {
  ORDER_LIMITS,
  ORDER_STATUSES,
  PRICED_PRODUCT_SLUGS,
  REQUEST_CATEGORY_SLUGS,
} from '../../config/business.js';
import { isValidIsoDate } from '../../lib/business-time.js';

/** Trims, collapses runs of whitespace and strips control characters. */
const cleanText = (max: number) =>
  z
    .string()
    .transform((value) =>
      value
        // Control characters are exactly what this strips, so the rule is intentional here.
        // eslint-disable-next-line no-control-regex
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
        .replace(/[ \t]+/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
        .trim(),
    )
    .pipe(z.string().max(max));

const optionalCleanText = (max: number) =>
  cleanText(max)
    .optional()
    .transform((value) => (value ? value : undefined));

export const referralCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9]{4,12}$/);

export const createOrderSchema = z
  .object({
    idempotencyKey: z.uuid(),
    items: z
      .array(
        z.strictObject({
          slug: z.enum(PRICED_PRODUCT_SLUGS),
          quantity: z.number().int().min(1).max(ORDER_LIMITS.maxQuantityPerItem),
        }),
      )
      .max(PRICED_PRODUCT_SLUGS.length)
      .default([]),
    otherTreatCategories: z.array(z.enum(REQUEST_CATEGORY_SLUGS)).max(5).default([]),
    otherTreats: optionalCleanText(600),
    customer: z.strictObject({
      name: cleanText(60).pipe(z.string().min(2)),
      phone: z.string().trim().max(24),
    }),
    neededOn: z.string().refine(isValidIsoDate, 'Invalid date'),
    deliveryNotes: optionalCleanText(300),
    noteMessage: optionalCleanText(240),
    referralCode: referralCodeSchema.optional().or(z.literal('').transform(() => undefined)),
    voiceNoteId: z.uuid().optional(),
    voiceTranscript: optionalCleanText(2000),
    humanCheckToken: z.string().max(4096).optional(),
    /** The customer tapped "I've made the transfer" before placing the order. */
    paymentSent: z.boolean().optional(),
    /** Hidden field real visitors never see; bots fill it in. */
    website: z.string().max(200).optional(),
  })
  .strict()
  .superRefine((order, context) => {
    const slugs = order.items.map((item) => item.slug);
    if (new Set(slugs).size !== slugs.length) {
      context.addIssue({ code: 'custom', path: ['items'], message: 'Duplicate items' });
    }
    const hasRequest = order.otherTreatCategories.length > 0 || Boolean(order.otherTreats);
    if (order.items.length === 0 && !hasRequest) {
      context.addIssue({ code: 'custom', path: ['items'], message: 'Choose at least one treat' });
    }
    if (order.otherTreatCategories.length > 0 && !order.otherTreats) {
      context.addIssue({
        code: 'custom',
        path: ['otherTreats'],
        message: 'Describe the other treats you want',
      });
    }
  });

export type CreateOrderInput = z.infer<typeof createOrderSchema>;

export const trackingTokenSchema = z.string().regex(/^[A-Za-z0-9_-]{20,64}$/);

export const orderStatusSchema = z.enum(ORDER_STATUSES);
