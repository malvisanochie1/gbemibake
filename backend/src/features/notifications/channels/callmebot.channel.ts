import { BUSINESS } from '../../../config/business.js';
import { env } from '../../../config/env.js';
import type { AlertChannel, OrderAlert } from '../notification.types.js';

const ENDPOINT = 'https://api.callmebot.com/whatsapp.php';

/**
 * CallMeBot sends a WhatsApp message to the owner's own number. Its key can
 * only message that number: it cannot read chats or act on the account.
 */
export const callMeBotChannel: AlertChannel = {
  name: 'callmebot',

  isConfigured: () => Boolean(env.CALLMEBOT_API_KEY),

  async send(alert: OrderAlert) {
    const apiKey = env.CALLMEBOT_API_KEY;
    if (!apiKey) throw new Error('CallMeBot is not configured.');

    const url = new URL(ENDPOINT);
    url.searchParams.set('phone', `+${env.CALLMEBOT_PHONE ?? BUSINESS.ownerWhatsApp}`);
    url.searchParams.set('text', alert.text);
    url.searchParams.set('apikey', apiKey);

    const response = await fetch(url, { signal: AbortSignal.timeout(12_000) });
    const body = await response.text();
    // CallMeBot answers 200 with an HTML page; failures say so in the text.
    if (!response.ok || /error|invalid|not\s+allowed|apikey/i.test(stripTags(body))) {
      throw new Error(`CallMeBot refused the message (HTTP ${response.status}).`);
    }
  },
};

function stripTags(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .slice(0, 500);
}
