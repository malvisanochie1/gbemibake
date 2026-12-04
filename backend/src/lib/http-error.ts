/** An error whose message is safe to show to the person using the site. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

export const badRequest = (code: string, message: string, details?: Record<string, unknown>) =>
  new HttpError(400, code, message, details);

export const notFound = (message = 'Not found.') => new HttpError(404, 'not_found', message);

export const unauthorized = (message = 'Please sign in again.') =>
  new HttpError(401, 'unauthorized', message);

export const conflict = (code: string, message: string) => new HttpError(409, code, message);

export const tooManyRequests = (retryAfterSeconds: number) =>
  new HttpError(429, 'rate_limited', 'Too many attempts. Please wait a little and try again.', {
    retryAfterSeconds,
  });
