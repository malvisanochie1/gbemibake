import { SITE } from '@/config/site';

const DEFAULT_GREETING = `Hello ${SITE.name}, I'd like to place an order.`;

export function buildWhatsAppLink(message: string = DEFAULT_GREETING): string {
  return `https://wa.me/${SITE.whatsappNumber}?text=${encodeURIComponent(message)}`;
}
