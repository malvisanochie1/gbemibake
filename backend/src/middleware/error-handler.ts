import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';

import { HttpError } from '../lib/http-error.js';

export const notFoundHandler: RequestHandler = (_request, response) => {
  response.status(404).json({ error: { code: 'not_found', message: 'Not found.' } });
};

/** Clients only ever see safe messages; details stay in the server log. */
export const errorHandler: ErrorRequestHandler = (error, request, response, _next) => {
  if (error instanceof HttpError) {
    if (error.status === 429 && typeof error.details?.retryAfterSeconds === 'number') {
      response.setHeader('Retry-After', String(error.details.retryAfterSeconds));
    }
    response.status(error.status).json({
      error: { code: error.code, message: error.message, details: error.details },
    });
    return;
  }

  if (error instanceof ZodError) {
    response.status(400).json({
      error: {
        code: 'invalid_input',
        message: 'Some details are missing or not quite right.',
        details: { fields: error.issues.map((issue) => issue.path.join('.')) },
      },
    });
    return;
  }

  const isPayloadError =
    typeof error === 'object' && error !== null && 'type' in error && 'status' in error;
  if (isPayloadError && (error as { status: number }).status < 500) {
    const status = (error as { status: number }).status;
    response.status(status).json({
      error: { code: 'bad_request', message: 'That request could not be read.' },
    });
    return;
  }

  console.error(`Unhandled error on ${request.method} ${request.path}:`, error);
  response
    .status(500)
    .json({ error: { code: 'server_error', message: 'Something went wrong. Please try again.' } });
};
