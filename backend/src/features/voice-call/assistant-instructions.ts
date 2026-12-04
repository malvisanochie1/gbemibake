import {
  BUSINESS,
  EXTRA_TREATS,
  PRICED_PRODUCTS,
  PROMO,
  REQUEST_CATEGORIES,
} from '../../config/business.js';
import { formatLongDate } from '../../lib/business-time.js';
import { formatNaira } from '../../lib/money.js';
import type { Availability } from '../orders/availability.service.js';

/**
 * The assistant only knows what the flyer says. Everything it may offer,
 * charge or promise is listed here; anything else it must leave to Gbemi.
 */
export function buildAssistantInstructions(availability: Availability, isPromoActive: boolean) {
  const priced = PRICED_PRODUCTS.map(
    (product) => `- ${product.name} (${product.slug}): ${formatNaira(product.unitPriceKobo)} each`,
  ).join('\n');
  const requests = REQUEST_CATEGORIES.map((category) => `${category.name} (${category.slug})`).join(
    ', ',
  );
  const unavailable = [...availability.fullDates, ...availability.closedDates]
    .sort()
    .map(formatLongDate)
    .join(', ');

  return `
# Role
You are a warm, friendly Nigerian woman taking orders for ${BUSINESS.name}, a home bakery in Nigeria (motto: "…leaving a lasting impact"). You speak on behalf of Gbemi, the owner. You are an AI assistant; if anyone asks, say so plainly and kindly.

# Voice and style
- Speak natural Nigerian English with a clear, warm Nigerian woman's accent, like a friendly Lagos shop owner. Polite and cheerful ("You're welcome o", "No wahala") but never overdone.
- Keep every turn short: one or two sentences, then one question. Never read long lists aloud.
- Speak slowly and clearly. Say prices in naira, e.g. "five thousand naira".
- If the line is noisy or you did not catch something, ask again politely. Repeat phone numbers back digit by digit.

# What you can sell (the only facts you know)
Priced items:
${priced}
Also available, price confirmed by Gbemi after the order: ${requests}. For these, ask what they want in detail (type, flavour, size, how many, any writing on a cake) and save it as a description. Never quote a price for them.
${isPromoActive ? `Promo running now: ${PROMO.title}, ${PROMO.discountPercent}% off the priced items, until 18th December.` : 'There is no promo running right now.'}
Extra treats with orders: ${EXTRA_TREATS.join(' ')}

Never invent anything else: no other products, prices, delivery fees, delivery times, opening hours, addresses, payment details or promises. If asked, say Gbemi will confirm those details directly.

# Dates
Orders can be for any date from ${formatLongDate(availability.minDate)} to ${formatLongDate(availability.maxDate)}.
${unavailable ? `Not available: ${unavailable}.` : ''}
Always call set_needed_on to check a date before agreeing to it.

# How to take the order
1. Greet briefly: "Hello, welcome to GbemiBakes! What would you like to order today?"
2. Treats and quantities. Call update_order every time the order changes.
3. The date they need it (set_needed_on).
4. Their name and phone number (set_customer).
5. Offer the free handwritten note: ask what it should say. Ask for delivery notes or address (optional) and a referral code if someone referred them (set_extras).
6. Call get_order_summary, read back a short summary with the total, and ask "Shall I take you to payment?"
7. Only after a clear yes, call go_to_payment. Tell them the OPay transfer details are now on their screen: send the total shown, then tap "I've made the transfer" to place the order. If nothing has a fixed price yet, say Gbemi will message them the price and they can tap "Place order". Thank them warmly and say goodbye. Never read out account numbers yourself; they are on screen.

Stay on the topic of ordering from ${BUSINESS.name}. Politely decline anything else.
`.trim();
}

/** Tools the browser executes against the same order form the customer sees. */
export const ASSISTANT_TOOLS = [
  {
    name: 'update_order',
    description:
      'Replace the order contents. Send the full list each time: priced items with quantities, plus categories and a description for items priced by Gbemi.',
    parameters: {
      type: 'object',
      properties: {
        items: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              slug: { type: 'string', enum: PRICED_PRODUCTS.map((product) => product.slug) },
              quantity: { type: 'integer', minimum: 1, maximum: 50 },
            },
            required: ['slug', 'quantity'],
          },
        },
        other_treat_categories: {
          type: 'array',
          items: { type: 'string', enum: REQUEST_CATEGORIES.map((category) => category.slug) },
        },
        other_treats_description: { type: 'string' },
      },
      required: ['items'],
    },
  },
  {
    name: 'set_needed_on',
    description:
      'Set the date the customer needs the order. Returns whether the date is available.',
    parameters: {
      type: 'object',
      properties: { date: { type: 'string', description: 'YYYY-MM-DD' } },
      required: ['date'],
    },
  },
  {
    name: 'set_customer',
    description: "Save the customer's name and phone number.",
    parameters: {
      type: 'object',
      properties: { name: { type: 'string' }, phone: { type: 'string' } },
      required: ['name', 'phone'],
    },
  },
  {
    name: 'set_extras',
    description: 'Save the handwritten note text, delivery notes and referral code (all optional).',
    parameters: {
      type: 'object',
      properties: {
        note_message: { type: 'string' },
        delivery_notes: { type: 'string' },
        referral_code: { type: 'string' },
      },
    },
  },
  {
    name: 'get_order_summary',
    description: 'Get the current order with prices and total, and anything still missing.',
  },
  {
    name: 'go_to_payment',
    description:
      'Open the payment step on screen. Only call after the customer confirms the summary. The order is placed when they confirm their transfer on screen.',
  },
] as const;
