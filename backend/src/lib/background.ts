import { waitUntil } from '@vercel/functions';

/**
 * Runs work after the response is sent. On Vercel the function stays alive
 * until it finishes; locally the promise simply runs on.
 */
export function runInBackground(task: () => Promise<void>): void {
  const promise = task().catch((error: unknown) => {
    console.error('Background task failed:', error);
  });
  try {
    waitUntil(promise);
  } catch {
    // Outside a Vercel request context the promise already runs on its own.
  }
}
