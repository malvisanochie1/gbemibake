import type { Request } from 'express';

/**
 * The visitor's address as reported by the hosting edge. Vercel sets
 * x-vercel-forwarded-for itself, so it cannot be spoofed by the client.
 */
export function clientIp(request: Request): string {
  const vercelForwarded = request.header('x-vercel-forwarded-for');
  if (vercelForwarded) return vercelForwarded.split(',')[0]?.trim() ?? 'unknown';
  return request.ip ?? request.socket.remoteAddress ?? 'unknown';
}
