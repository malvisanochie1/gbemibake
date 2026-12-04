import {
  EXTRA_TREATS,
  ORDER_LIMITS,
  PRICED_PRODUCTS,
  PROMO,
  REQUEST_CATEGORIES,
} from '../../config/business.js';
import { env } from '../../config/env.js';
import { getAvailability } from '../orders/availability.service.js';
import { isPromoActive } from '../orders/order-pricing.js';
import { isVoiceCallEnabled } from '../voice-call/voice-call.service.js';

export async function getCatalog(now = new Date()) {
  const availability = await getAvailability(now);

  return {
    products: PRICED_PRODUCTS.map((product) => ({ ...product })),
    requestCategories: REQUEST_CATEGORIES.map((category) => ({ ...category })),
    promo: {
      title: PROMO.title,
      discountPercent: PROMO.discountPercent,
      startsAt: PROMO.startsAt.toISOString(),
      endsAt: PROMO.endsAt.toISOString(),
      isActive: isPromoActive(now),
    },
    extraTreats: [...EXTRA_TREATS],
    availability,
    voiceNotes: {
      maxSeconds: ORDER_LIMITS.voiceNoteMaxSeconds,
      isTranscriptionEnabled: Boolean(env.GROQ_API_KEY),
    },
    voiceCall: {
      isEnabled: isVoiceCallEnabled(),
      maxSeconds: env.VOICE_CALL_MAX_SECONDS,
    },
    isHumanCheckRequired: Boolean(env.TURNSTILE_SECRET_KEY),
  };
}
