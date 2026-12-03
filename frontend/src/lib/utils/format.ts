const NAIRA = new Intl.NumberFormat('en-NG', { maximumFractionDigits: 0 });

export function formatNaira(amount: number): string {
  return `₦${NAIRA.format(amount)}`;
}

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}
