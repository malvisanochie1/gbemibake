import { BUSINESS, REQUEST_CATEGORIES } from '../../config/business.js';
import { env } from '../../config/env.js';
import { formatLongDate } from '../../lib/business-time.js';
import { formatNaira } from '../../lib/money.js';
import { formatPhoneForDisplay } from '../../lib/phone.js';

export interface OrderMessageInput {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  neededOn: string;
  deliveryNotes: string | null;
  items: { productName: string; quantity: number; lineTotalKobo: number }[];
  otherTreatCategories: string[];
  otherTreats: string | null;
  noteMessage: string | null;
  subtotalKobo: number;
  discountKobo: number;
  totalKobo: number;
  promoApplied: boolean;
  referrerName: string | null;
  voiceNoteUrl: string | null;
  voiceTranscript: string | null;
}

/** WhatsApp caps messages; long free text is trimmed so the alert always sends. */
const clip = (value: string, max: number) =>
  value.length > max ? `${value.slice(0, max - 1)}…` : value;

/** The order as one tidy WhatsApp message for the owner. */
export function buildOrderMessage(order: OrderMessageInput): string {
  const lines: string[] = [
    `🧁 *New ${BUSINESS.name} order ${order.orderNumber}*`,
    '',
    `*Customer:* ${order.customerName}`,
    `*Phone:* ${formatPhoneForDisplay(order.customerPhone)} (wa.me/${order.customerPhone})`,
    `*Needed on:* ${formatLongDate(order.neededOn)}`,
  ];

  if (order.items.length > 0) {
    lines.push('', '*Items*');
    for (const item of order.items) {
      lines.push(`• ${item.quantity} × ${item.productName}: ${formatNaira(item.lineTotalKobo)}`);
    }
  }

  if (order.otherTreats) {
    const categories = order.otherTreatCategories
      .map((slug) => REQUEST_CATEGORIES.find((category) => category.slug === slug)?.name ?? slug)
      .join(', ');
    lines.push(
      '',
      `*Other treats${categories ? ` (${categories})` : ''}:* price to confirm`,
      clip(order.otherTreats, 600),
    );
  }

  if (order.subtotalKobo > 0) {
    lines.push('', `Subtotal: ${formatNaira(order.subtotalKobo)}`);
    if (order.promoApplied) lines.push(`Promo 10% off: −${formatNaira(order.discountKobo)}`);
    lines.push(
      `*Total: ${formatNaira(order.totalKobo)}*${order.otherTreats ? ' + other treats' : ''}`,
    );
  }

  if (order.noteMessage) {
    lines.push('', `✍️ *Handwritten note:* "${clip(order.noteMessage, 240)}"`);
  }
  if (order.referrerName) {
    lines.push('', `🎁 *Referred by ${order.referrerName}*: free gift for this order`);
  }
  if (order.voiceNoteUrl) {
    lines.push('', `🎙️ *Voice note:* ${order.voiceNoteUrl}`);
    if (order.voiceTranscript) lines.push(`"${clip(order.voiceTranscript, 500)}"`);
  }
  if (order.deliveryNotes) {
    lines.push('', `📍 *Delivery notes:* ${clip(order.deliveryNotes, 300)}`);
  }

  lines.push('', `Manage: ${new URL(`/admin?order=${order.id}`, env.PUBLIC_SITE_URL).toString()}`);
  return lines.join('\n');
}
