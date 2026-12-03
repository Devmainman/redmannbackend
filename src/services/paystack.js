import crypto from 'node:crypto';
import { httpError } from '../utils/httpError.js';

const BASE = 'https://api.paystack.co';
const key = () => process.env.PAYSTACK_SECRET_KEY;
export const paystackEnabled = () => Boolean(key());

async function call(path, options = {}) {
  if (!paystackEnabled()) throw httpError(503, 'Online payments are not yet enabled. Please contact the studio.');
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: { Authorization: `Bearer ${key()}`, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(15000),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.status) throw httpError(502, json.message || 'Payment provider error');
  return json.data;
}

/** amount in naira – converted to kobo here */
export const initializeTransaction = ({ email, amount, reference, callbackUrl, metadata }) =>
  call('/transaction/initialize', {
    method: 'POST',
    body: JSON.stringify({ email, amount: Math.round(amount * 100), currency: 'NGN', reference, callback_url: callbackUrl, metadata }),
  });

export const verifyTransaction = (reference) => call(`/transaction/verify/${encodeURIComponent(reference)}`);

export function isValidSignature(rawBody, signature) {
  if (!paystackEnabled() || !signature) return false;
  const hash = crypto.createHmac('sha512', key()).update(rawBody).digest('hex');
  const a = Buffer.from(hash);
  const b = Buffer.from(String(signature));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
