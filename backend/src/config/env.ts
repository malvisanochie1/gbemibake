import { z } from 'zod';

const optionalText = z
  .string()
  .trim()
  .transform((value) => (value === '' ? undefined : value))
  .optional();

const secret = z.string().min(32, 'must be at least 32 characters');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().url(),
  PUBLIC_SITE_URL: z.string().url(),
  /** Public address of this API; on Vercel it falls back to the production domain. */
  PUBLIC_API_URL: optionalText.pipe(z.string().url().optional()),
  VERCEL_PROJECT_PRODUCTION_URL: optionalText,
  ALLOWED_ORIGINS: z
    .string()
    .default('')
    .transform((value) =>
      value
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
    ),

  ADMIN_PASSWORD_HASH: z.string().startsWith('$argon2id$'),
  SESSION_SECRET: secret,
  SIGNING_SECRET: secret,
  CRON_SECRET: optionalText,

  GROQ_API_KEY: optionalText,
  TRANSCRIPTION_DAILY_LIMIT: z.coerce.number().int().min(0).default(300),

  TURNSTILE_SECRET_KEY: optionalText,

  GEMINI_API_KEY: optionalText,
  GEMINI_LIVE_MODEL: z.string().default('gemini-3.8-live'),
  GEMINI_LIVE_VOICE: z.string().default('Sulafat'),
  GEMINI_LIVE_FALLBACK_VOICE: z.string().default('Aoede'),
  VOICE_CALL_DAILY_LIMIT: z.coerce.number().int().min(0).default(40),
  VOICE_CALL_MAX_SECONDS: z.coerce.number().int().min(60).max(900).default(300),

  WHATSAPP_ALERT_PROVIDER: z.enum(['auto', 'callmebot', 'cloud', 'off']).default('auto'),
  CALLMEBOT_API_KEY: optionalText,
  CALLMEBOT_PHONE: optionalText,
  WHATSAPP_CLOUD_TOKEN: optionalText,
  WHATSAPP_CLOUD_PHONE_NUMBER_ID: optionalText,
  WHATSAPP_CLOUD_RECIPIENT: optionalText,
  WHATSAPP_CLOUD_TEMPLATE: optionalText,
  WHATSAPP_CLOUD_TEMPLATE_LANGUAGE: z.string().default('en'),
});

export type Env = z.infer<typeof envSchema>;

function loadEnv(): Env {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const problems = parsed.error.issues
      .map((issue) => `  ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${problems}`);
  }
  return parsed.data;
}

export const env = loadEnv();

export const publicApiUrl =
  env.PUBLIC_API_URL ??
  (env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`
    : `http://localhost:${env.PORT}`);

export const isProduction = env.NODE_ENV === 'production';
