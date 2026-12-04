import { BUSINESS } from '../../../config/business.js';
import { env } from '../../../config/env.js';
import { formatPhoneForDisplay } from '../../../lib/phone.js';
import type { AlertChannel, OrderAlert } from '../notification.types.js';

const GRAPH_VERSION = 'v23.0';

/**
 * The official WhatsApp Business (Cloud) API. Business-initiated messages
 * need an approved template, so when WHATSAPP_CLOUD_TEMPLATE is set the
 * alert is sent as that template (order number, customer, phone); otherwise
 * as plain text, which Meta delivers inside an open 24-hour chat window.
 */
export const whatsAppCloudChannel: AlertChannel = {
  name: 'cloud',

  isConfigured: () => Boolean(env.WHATSAPP_CLOUD_TOKEN && env.WHATSAPP_CLOUD_PHONE_NUMBER_ID),

  async send(alert: OrderAlert) {
    const token = env.WHATSAPP_CLOUD_TOKEN;
    const phoneNumberId = env.WHATSAPP_CLOUD_PHONE_NUMBER_ID;
    if (!token || !phoneNumberId) throw new Error('WhatsApp Cloud API is not configured.');

    const recipient = env.WHATSAPP_CLOUD_RECIPIENT ?? BUSINESS.ownerWhatsApp;
    const payload = env.WHATSAPP_CLOUD_TEMPLATE
      ? {
          messaging_product: 'whatsapp',
          to: recipient,
          type: 'template',
          template: {
            name: env.WHATSAPP_CLOUD_TEMPLATE,
            language: { code: env.WHATSAPP_CLOUD_TEMPLATE_LANGUAGE },
            components: [
              {
                type: 'body',
                parameters: [
                  { type: 'text', text: alert.orderNumber },
                  { type: 'text', text: alert.customerName },
                  { type: 'text', text: formatPhoneForDisplay(alert.customerPhone) },
                ],
              },
            ],
          },
        }
      : {
          messaging_product: 'whatsapp',
          to: recipient,
          type: 'text',
          text: { body: alert.text, preview_url: false },
        };

    const response = await fetch(
      `https://graph.facebook.com/${GRAPH_VERSION}/${phoneNumberId}/messages`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(12_000),
      },
    );
    if (!response.ok) {
      const detail = (await response.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;
      throw new Error(
        `WhatsApp Cloud API refused the message (HTTP ${response.status}): ${detail?.error?.message ?? 'no details'}`,
      );
    }
  },
};
