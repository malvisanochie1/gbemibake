import { z } from 'zod';

/** Public settings only: everything here ships to the browser. */
const publicEnvSchema = z.object({
  apiUrl: z.string().url().default('http://localhost:4000'),
  siteUrl: z.string().url().default('http://localhost:3000'),
  turnstileSiteKey: z.string().optional(),
});

export const publicEnv = publicEnvSchema.parse({
  apiUrl: process.env.NEXT_PUBLIC_API_URL || undefined,
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || undefined,
  turnstileSiteKey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || undefined,
});
