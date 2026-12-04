/** 2348050775021 → 0805 077 5021; other countries keep their + prefix. */
export function formatPhone(phone: string): string {
  if (/^234\d{10}$/.test(phone)) {
    const local = `0${phone.slice(3)}`;
    return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
  }
  return `+${phone}`;
}
