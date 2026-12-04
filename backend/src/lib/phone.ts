/**
 * Normalises a phone number to international digits without "+".
 * Nigerian local numbers (080…, 70…, +234…) become 234XXXXXXXXXX; other
 * countries must be written with their country code.
 */
export function normalisePhone(input: string): string | null {
  const compact = input.replace(/[\s().-]/g, '');
  if (!/^\+?\d{7,16}$/.test(compact)) return null;

  const digits = compact.replace(/^\+/, '');
  if (/^0[789][01]\d{8}$/.test(digits)) return `234${digits.slice(1)}`;
  if (/^[789][01]\d{8}$/.test(digits)) return `234${digits}`;
  if (/^234[789][01]\d{8}$/.test(digits)) return digits;
  if (compact.startsWith('+') && !digits.startsWith('234') && digits.length >= 8) return digits;
  return null;
}

/** 2348050775021 → 0805 077 5021, keeping other countries as +digits. */
export function formatPhoneForDisplay(phone: string): string {
  if (/^234\d{10}$/.test(phone)) {
    const local = `0${phone.slice(3)}`;
    return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
  }
  return `+${phone}`;
}
