import { env } from '../../config/env.js';
import { HttpError } from '../../lib/http-error.js';
import { consumeRateLimit, refundRateLimit } from '../../middleware/rate-limit.js';
import { getAvailability } from '../orders/availability.service.js';
import { isPromoActive } from '../orders/order-pricing.js';
import { ASSISTANT_TOOLS, buildAssistantInstructions } from './assistant-instructions.js';

const CLIENT_SECRETS_URL = 'https://api.openai.com/v1/realtime/client_secrets';

export function isVoiceCallEnabled(): boolean {
  return Boolean(env.OPENAI_API_KEY) && env.VOICE_CALL_DAILY_LIMIT > 0;
}

const VISITOR_CALLS_PER_HOUR = 8;
const DAILY_CAP_KEY = 'voice-call:all';

interface StartOptions {
  /** Rate-limit key for a customer. Left out for the signed-in owner. */
  visitorKey?: string;
  isOwner?: boolean;
  now?: Date;
}

/** Turns an OpenAI refusal into a plain reason the owner can act on. */
export function describeOpenAiFailure(status: number | null, body: unknown): string {
  const error = (body as { error?: { code?: string; type?: string; message?: string } } | null)
    ?.error;
  const code = error?.code ?? error?.type ?? '';
  if (status === null) return 'OpenAI could not be reached from the server.';
  if (status === 401) return 'OpenAI rejected the API key. Check OPENAI_API_KEY in Vercel.';
  if (code === 'insufficient_quota') {
    return 'The OpenAI account has no credit. Add credit under Billing on platform.openai.com.';
  }
  if (status === 403) {
    return 'The OpenAI key is not allowed to use Realtime. Give the key Realtime (Write) access.';
  }
  if (status === 429) return 'OpenAI is rate limiting this account. Try again in a minute.';
  if (code === 'model_not_found' || status === 404) {
    return `This OpenAI account cannot use the ${env.OPENAI_REALTIME_MODEL} model.`;
  }
  return `OpenAI refused the call (HTTP ${status}${error?.message ? `: ${error.message.slice(0, 160)}` : ''}).`;
}

/**
 * Mints a short-lived key so the browser can talk to OpenAI directly. Our
 * real API key never leaves the server. Customers have an hourly and a daily
 * cap; the signed-in owner has none, so the assistant can be tested freely.
 * Attempts that fail on OpenAI's side are given back to the caps.
 */
export async function startVoiceCallSession({
  visitorKey,
  isOwner = false,
  now = new Date(),
}: StartOptions = {}) {
  if (!env.OPENAI_API_KEY || !isVoiceCallEnabled()) {
    throw new HttpError(503, 'voice_call_off', 'The voice assistant is not available right now.');
  }

  const counted: string[] = [];
  if (!isOwner) {
    if (visitorKey) {
      const visitor = await consumeRateLimit(visitorKey, VISITOR_CALLS_PER_HOUR, 3600);
      counted.push(visitorKey);
      if (!visitor.allowed) {
        throw new HttpError(
          429,
          'rate_limited',
          'You have made several calls this hour. Please order with the form, or try again later.',
          { retryAfterSeconds: visitor.retryAfterSeconds },
        );
      }
    }
    const dailyCap = await consumeRateLimit(DAILY_CAP_KEY, env.VOICE_CALL_DAILY_LIMIT, 86_400);
    counted.push(DAILY_CAP_KEY);
    if (!dailyCap.allowed) {
      throw new HttpError(
        503,
        'voice_call_busy',
        'The voice assistant is fully booked for today. Please order with the form instead.',
      );
    }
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
    const body: unknown = response ? await response.json().catch(() => null) : null;
    const reason = describeOpenAiFailure(response?.status ?? null, body);
    console.error(`Voice session could not start: ${reason}`);
    await Promise.all(counted.map((key) => refundRateLimit(key)));
    throw new HttpError(
      503,
      'voice_call_failed',
      isOwner ? reason : 'The voice assistant could not start. Please try again.',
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
