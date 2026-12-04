import { env } from '../../config/env.js';
import {
  findCustomerById,
  findOrderById,
  listOrderItems,
  setNotificationResult,
} from '../orders/orders.repository.js';
import { voiceNoteListenUrl } from '../voice-notes/voice-notes.links.js';
import { callMeBotChannel } from './channels/callmebot.channel.js';
import { whatsAppCloudChannel } from './channels/whatsapp-cloud.channel.js';
import type { AlertChannel } from './notification.types.js';
import { buildOrderMessage } from './order-message.js';

/**
 * Picks the WhatsApp connector from configuration alone. With no key set
 * this returns null and orders carry on untouched: alerts are an add-on.
 */
export function activeAlertChannel(): AlertChannel | null {
  switch (env.WHATSAPP_ALERT_PROVIDER) {
    case 'off':
      return null;
    case 'callmebot':
      return callMeBotChannel.isConfigured() ? callMeBotChannel : null;
    case 'cloud':
      return whatsAppCloudChannel.isConfigured() ? whatsAppCloudChannel : null;
    case 'auto':
      if (whatsAppCloudChannel.isConfigured()) return whatsAppCloudChannel;
      if (callMeBotChannel.isConfigured()) return callMeBotChannel;
      return null;
  }
}

export async function buildAlertText(orderId: string): Promise<string | null> {
  const order = await findOrderById(orderId);
  if (!order) return null;

  const [items, referrer] = await Promise.all([
    listOrderItems(order.id),
    order.referredByCustomerId ? findCustomerById(order.referredByCustomerId) : undefined,
  ]);

  return buildOrderMessage({
    ...order,
    items,
    referrerName: referrer?.name ?? null,
    voiceNoteUrl: order.voiceNoteId ? voiceNoteListenUrl(order.voiceNoteId) : null,
  });
}

/** Never throws: the outcome is stored on the order and shown on the orders page. */
export async function sendNewOrderAlert(orderId: string): Promise<void> {
  const channel = activeAlertChannel();
  if (!channel) {
    await setNotificationResult(orderId, 'skipped', null);
    return;
  }

  try {
    const order = await findOrderById(orderId);
    const text = await buildAlertText(orderId);
    if (!order || !text) return;

    await channel.send({
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      text,
    });
    await setNotificationResult(orderId, 'sent', null);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error(`WhatsApp alert for order ${orderId} failed: ${message}`);
    await setNotificationResult(orderId, 'failed', message.slice(0, 300));
  }
}
