import { waitUntil } from '@vercel/functions';

/**
 * Run work after the response has been sent (emails, webhooks).
 * On Vercel, waitUntil keeps the function alive until the promise settles;
 * in plain Node it simply lets the promise run. Never throws.
 */
export function background(promise) {
  const safe = Promise.resolve(promise).catch((err) => console.error('[background]', err?.message || err));
  try {
    waitUntil(safe);
  } catch {
    /* not on Vercel */
  }
  return safe;
}
