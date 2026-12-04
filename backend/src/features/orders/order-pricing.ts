import { PRICED_PRODUCTS, PROMO, type PricedProductSlug } from '../../config/business.js';
import { percentOf } from '../../lib/money.js';

export interface RequestedItem {
  slug: PricedProductSlug;
  quantity: number;
}

export interface PricedLine {
  slug: PricedProductSlug;
  name: string;
  unitPriceKobo: number;
  quantity: number;
  lineTotalKobo: number;
}

export interface PriceBreakdown {
  lines: PricedLine[];
  subtotalKobo: number;
  discountKobo: number;
  totalKobo: number;
  promoApplied: boolean;
}

export function isPromoActive(now: Date = new Date()): boolean {
  return now >= PROMO.startsAt && now <= PROMO.endsAt;
}

/** Prices always come from the server's own catalogue; the client only sends slugs and quantities. */
export function priceOrder(items: RequestedItem[], now: Date = new Date()): PriceBreakdown {
  const lines = items.map((item) => {
    const product = PRICED_PRODUCTS.find((candidate) => candidate.slug === item.slug);
    if (!product) throw new Error(`Unknown product: ${item.slug}`);
    return {
      slug: product.slug,
      name: product.name,
      unitPriceKobo: product.unitPriceKobo,
      quantity: item.quantity,
      lineTotalKobo: product.unitPriceKobo * item.quantity,
    };
  });

  const subtotalKobo = lines.reduce((sum, line) => sum + line.lineTotalKobo, 0);
  const promoApplied = isPromoActive(now) && subtotalKobo > 0;
  const discountKobo = promoApplied ? percentOf(subtotalKobo, PROMO.discountPercent) : 0;

  return {
    lines,
    subtotalKobo,
    discountKobo,
    totalKobo: subtotalKobo - discountKobo,
    promoApplied,
  };
}
