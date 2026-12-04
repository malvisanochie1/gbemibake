import { env } from '../../config/env.js';
import { consumeRateLimit } from '../../middleware/rate-limit.js';
import { FILE_EXTENSIONS } from './audio-format.js';

const GROQ_TRANSCRIBE_URL = 'https://api.groq.com/openai/v1/audio/transcriptions';
const MODEL = 'whisper-large-v3-turbo';

/**
 * Speech to text with Groq Whisper. Returns null (never throws) when no key
 * is set, the daily cap is reached or Groq is unavailable: the voice note
 * itself is still kept and sent.
 */
export async function transcribe(audio: Buffer, mimeType: string): Promise<string | null> {
  if (!env.GROQ_API_KEY || env.TRANSCRIPTION_DAILY_LIMIT === 0) return null;

  const dailyCap = await consumeRateLimit('transcribe:all', env.TRANSCRIPTION_DAILY_LIMIT, 86_400);
  if (!dailyCap.allowed) return null;

  const form = new FormData();
  const extension = FILE_EXTENSIONS[mimeType] ?? 'webm';
  form.set('file', new Blob([new Uint8Array(audio)], { type: mimeType }), `note.${extension}`);
  form.set('model', MODEL);
  form.set('language', 'en');
  form.set('response_format', 'json');
  form.set('temperature', '0');

  try {
    const response = await fetch(GROQ_TRANSCRIBE_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.GROQ_API_KEY}` },
      body: form,
      signal: AbortSignal.timeout(25_000),
    });
    if (!response.ok) {
      console.warn(`Transcription failed with HTTP ${response.status}.`);
      return null;
    }
    const result = (await response.json()) as { text?: string };
    const text = result.text?.trim();
    return text ? text.slice(0, 2000) : null;
  } catch (error) {
    console.warn('Transcription request failed:', error instanceof Error ? error.message : error);
    return null;
  }
}
