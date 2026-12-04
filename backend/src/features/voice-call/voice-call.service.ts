import { env } from '../../config/env.js';
import { HttpError } from '../../lib/http-error.js';
import { consumeRateLimit } from '../../middleware/rate-limit.js';
import { getAvailability } from '../orders/availability.service.js';
import { isPromoActive } from '../orders/order-pricing.js';
import { ASSISTANT_TOOLS, buildAssistantInstructions } from './assistant-instructions.js';

const CLIENT_SECRETS_URL = 'https://api.openai.com/v1/realtime/client_secrets';

export function isVoiceCallEnabled(): boolean {
  return Boolean(env.OPENAI_API_KEY) && env.VOICE_CALL_DAILY_LIMIT > 0;
}

/**
 * Mints a short-lived key so the browser can talk to OpenAI directly. Our
 * real API key never leaves the server, and a daily cap bounds the cost.
 */
export async function startVoiceCallSession(now = new Date()) {
  if (!env.OPENAI_API_KEY || !isVoiceCallEnabled()) {
    throw new HttpError(503, 'voice_call_off', 'The voice assistant is not available right now.');
  }

  const dailyCap = await consumeRateLimit('voice-call:all', env.VOICE_CALL_DAILY_LIMIT, 86_400);
  if (!dailyCap.allowed) {
    throw new HttpError(
      503,
      'voice_call_busy',
      'The voice assistant is fully booked for today. Please order with the form instead.',
    );
  }

  const availability = await getAvailability(now);
  const response = await fetch(CLIENT_SECRETS_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      expires_after: { anchor: 'created_at', seconds: 120 },
      session: {
        type: 'realtime',
        model: env.OPENAI_REALTIME_MODEL,
        instructions: buildAssistantInstructions(availability, isPromoActive(now)),
        tools: ASSISTANT_TOOLS,
        tool_choice: 'auto',
        max_output_tokens: 600,
        audio: {
          input: {
            noise_reduction: { type: 'near_field' },
            transcription: { model: 'gpt-4o-mini-transcribe', language: 'en' },
            turn_detection: { type: 'semantic_vad', eagerness: 'low' },
          },
          output: { voice: env.OPENAI_REALTIME_VOICE },
        },
      },
    }),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null);

  if (!response?.ok) {
    console.error(`Voice session could not start (HTTP ${response?.status ?? 'network error'}).`);
    throw new HttpError(
      503,
      'voice_call_failed',
      'The voice assistant could not start. Please try again.',
    );
  }

  const secret = (await response.json()) as { value: string; expires_at: number };
  return {
    clientSecret: secret.value,
    expiresAt: secret.expires_at,
    model: env.OPENAI_REALTIME_MODEL,
    maxCallSeconds: env.VOICE_CALL_MAX_SECONDS,
  };
}
