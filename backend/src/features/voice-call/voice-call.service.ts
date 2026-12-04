import { env } from '../../config/env.js';
import { HttpError } from '../../lib/http-error.js';
import { consumeRateLimit, refundRateLimit } from '../../middleware/rate-limit.js';
import { getAvailability } from '../orders/availability.service.js';
import { isPromoActive } from '../orders/order-pricing.js';
import { ASSISTANT_TOOLS, buildAssistantInstructions } from './assistant-instructions.js';

const AUTH_TOKENS_URL = 'https://generativelanguage.googleapis.com/v1beta/auth_tokens';
const VISITOR_CALLS_PER_HOUR = 8;
const DAILY_CAP_KEY = 'voice-call:all';
/** A token must open its call within this window, or it expires unused. */
const CONNECT_WINDOW_MS = 60_000;

export function isVoiceCallEnabled(): boolean {
  return Boolean(env.GEMINI_API_KEY) && env.VOICE_CALL_DAILY_LIMIT > 0;
}

interface StartOptions {
  /** Rate-limit key for a customer. Left out for the signed-in owner. */
  visitorKey?: string;
  isOwner?: boolean;
  /** Retry with the plain backup voice after the main voice failed to start. */
  useFallbackVoice?: boolean;
  now?: Date;
}

/**
 * The whole Live session setup: model, voice, instructions and the order
 * tools. It is locked into the token, so the browser cannot change the
 * assistant's instructions or use the token for anything else.
 */
export function buildLiveSetup(instructions: string, voice: string) {
  return {
    model: `models/${env.GEMINI_LIVE_MODEL}`,
    generationConfig: {
      responseModalities: ['AUDIO'],
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } },
    },
    systemInstruction: { parts: [{ text: instructions }] },
    tools: [
      {
        functionDeclarations: ASSISTANT_TOOLS.map((tool) => ({ ...tool, behavior: 'BLOCKING' })),
      },
    ],
    realtimeInputConfig: {
      automaticActivityDetection: { silenceDurationMs: 900, prefixPaddingMs: 300 },
    },
  };
}

/** Turns a Gemini refusal into a plain reason the owner can act on. */
export function describeGeminiFailure(status: number | null, body: unknown): string {
  const error = (body as { error?: { status?: string; message?: string } } | null)?.error;
  const message = error?.message ?? '';
  if (status === null) return 'Google Gemini could not be reached from the server.';
  if (/api key/i.test(message) || status === 401) {
    return 'Google rejected the Gemini API key. Check GEMINI_API_KEY in Vercel.';
  }
  if (status === 403) {
    return 'This Gemini API key is not allowed to use the Live API. Check the key in Google AI Studio.';
  }
  if (status === 429 || error?.status === 'RESOURCE_EXHAUSTED') {
    return 'The Gemini quota is used up for now. It resets automatically; try again later.';
  }
  return `Google refused the call (HTTP ${status}${message ? `: ${message.slice(0, 160)}` : ''}).`;
}

/**
 * Mints a single-use Gemini Live token so the browser can talk to Google
 * directly. Our real API key never leaves the server. Customers have an
 * hourly and a daily cap; the signed-in owner has none, so the assistant can
 * be tested freely. Attempts that fail on Google's side are given back.
 */
export async function startVoiceCallSession({
  visitorKey,
  isOwner = false,
  useFallbackVoice = false,
  now = new Date(),
}: StartOptions = {}) {
  if (!env.GEMINI_API_KEY || !isVoiceCallEnabled()) {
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
  const voice = useFallbackVoice ? env.GEMINI_LIVE_FALLBACK_VOICE : env.GEMINI_LIVE_VOICE;
  const setup = buildLiveSetup(buildAssistantInstructions(availability, isPromoActive(now)), voice);

  const response = await fetch(AUTH_TOKENS_URL, {
    method: 'POST',
    headers: { 'x-goog-api-key': env.GEMINI_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      uses: 1,
      expireTime: new Date(now.getTime() + (env.VOICE_CALL_MAX_SECONDS + 120) * 1000).toISOString(),
      newSessionExpireTime: new Date(now.getTime() + CONNECT_WINDOW_MS).toISOString(),
      bidiGenerateContentSetup: setup,
    }),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null);

  const body: unknown = response ? await response.json().catch(() => null) : null;
  const token = (body as { name?: string } | null)?.name;

  if (!response?.ok || !token) {
    const reason = describeGeminiFailure(response?.status ?? null, body);
    console.error(`Voice session could not start: ${reason}`);
    await Promise.all(counted.map((key) => refundRateLimit(key)));
    throw new HttpError(
      503,
      'voice_call_failed',
      isOwner ? reason : 'The voice assistant could not start. Please try again.',
    );
  }

  return {
    token,
    setup,
    voice,
    maxCallSeconds: env.VOICE_CALL_MAX_SECONDS,
  };
}
