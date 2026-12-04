const NAIRA = new Intl.NumberFormat('en-NG', { maximumFractionDigits: 0 });

export function formatNaira(amount: number): string {
  return `₦${NAIRA.format(amount)}`;
}

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

/** Amounts from the API are in kobo (₦1 = 100 kobo). */
export function formatKobo(kobo: number): string {
  return formatNaira(Math.round(kobo / 100));
}
