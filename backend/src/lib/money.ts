const NAIRA = new Intl.NumberFormat('en-NG', { maximumFractionDigits: 0 });

export function formatNaira(kobo: number): string {
  return `₦${NAIRA.format(Math.round(kobo / 100))}`;
}

/** Percentage of an amount in kobo, rounded down so the customer is never over-discounted by rounding. */
export function percentOf(kobo: number, percent: number): number {
  return Math.floor((kobo * percent) / 100);
}
