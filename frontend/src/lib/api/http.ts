import type { z } from 'zod';

import { publicEnv } from '@/config/env';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields: string[] = [],
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const NETWORK_MESSAGE = 'We could not reach GbemiBakes. Check your connection and try again.';

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  rawBody?: BodyInit;
  timeoutMs?: number;
  /** "public" calls the API directly; "admin" goes through this site's proxy. */
  via?: 'public' | 'admin';
}

/** Fetches JSON, checks it against a schema and turns failures into friendly ApiErrors. */
export async function apiRequest<T>(
  path: string,
  schema: z.ZodType<T>,
  { body, rawBody, timeoutMs = 20_000, via = 'public', headers, ...init }: RequestOptions = {},
): Promise<T> {
  const url = via === 'admin' ? path : `${publicEnv.apiUrl}${path}`;
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...headers,
      },
      body: rawBody ?? (body !== undefined ? JSON.stringify(body) : undefined),
      credentials: via === 'admin' ? 'same-origin' : 'omit',
      cache: 'no-store',
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    throw new ApiError(0, 'network', NETWORK_MESSAGE);
  }

  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const error = (
      payload as {
        error?: { code?: string; message?: string; details?: { fields?: string[] } };
      } | null
    )?.error;
    throw new ApiError(
      response.status,
      error?.code ?? 'unknown',
      error?.message ?? 'Something went wrong. Please try again.',
      error?.details?.fields ?? [],
    );
  }

  const parsed = schema.safeParse(payload);
  if (!parsed.success) throw new ApiError(response.status, 'bad_response', NETWORK_MESSAGE);
  return parsed.data;
}
