/** Facts from the GbemiBakes flyer. Prices are in kobo (₦1 = 100 kobo). */
export const BUSINESS = {
  name: 'GbemiBakes',
  ownerWhatsApp: '2348050775021',
  timeZoneOffsetMinutes: 60, // Africa/Lagos, no daylight saving
} as const;

export const PROMO = {
  title: 'Christmas & Birthday Promo',
  discountPercent: 10,
  startsAt: new Date('2026-12-04T00:00:00+01:00'),
  endsAt: new Date('2026-12-18T23:59:59+01:00'),
} as const;

export const PRICED_PRODUCTS = [
  { slug: 'fruit-parfait', name: 'Fruit Parfait', unitPriceKobo: 500_000 },
  { slug: 'cake-parfait', name: 'Cake Parfait', unitPriceKobo: 300_000 },
] as const;

/** Sold on the flyer without a printed price: the customer describes the order and the price is confirmed. */
export const REQUEST_CATEGORIES = [
  { slug: 'cakes', name: 'Cakes' },
  { slug: 'pies', name: 'Pies' },
  { slug: 'doughnuts', name: 'Doughnuts' },
  { slug: 'snacks', name: 'Snacks' },
  { slug: 'more', name: 'Something else' },
] as const;

export const EXTRA_TREATS = [
  'Every package comes with a FREE handwritten note.',
  'Other surprise gift items depending on your order.',
  'Every order placed through a referral comes with a FREE gift!',
] as const;

export type PricedProductSlug = (typeof PRICED_PRODUCTS)[number]['slug'];
export type RequestCategorySlug = (typeof REQUEST_CATEGORIES)[number]['slug'];

export const PRICED_PRODUCT_SLUGS = PRICED_PRODUCTS.map((product) => product.slug) as [
  PricedProductSlug,
  ...PricedProductSlug[],
];
export const REQUEST_CATEGORY_SLUGS = REQUEST_CATEGORIES.map((category) => category.slug) as [
  RequestCategorySlug,
  ...RequestCategorySlug[],
];

export const ORDER_LIMITS = {
  maxQuantityPerItem: 50,
  voiceNoteMaxSeconds: 120,
  voiceNoteMaxBytes: 4 * 1024 * 1024,
  voiceNoteRetentionDays: 30,
} as const;

export const ORDER_STATUSES = [
  'received',
  'confirmed',
  'preparing',
  'ready',
  'delivered',
  'cancelled',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];
