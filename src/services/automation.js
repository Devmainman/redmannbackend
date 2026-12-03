import crypto from 'node:crypto';
import { background } from '../utils/background.js';

/**
 * Sends business events to one automation webhook (Make or Zapier).
 * The scenario there writes to Notion (Leads, Clients, Bookings, Finance) and
 * creates/updates Google Calendar events. Fire-and-forget with a short timeout.
 *
 * Events: enquiry.created, booking.requested, booking.status_changed, payment.succeeded
 */
export function emit(event, data) {
  const url = process.env.AUTOMATION_WEBHOOK_URL;
  if (!url) return;
  const body = JSON.stringify({ event, at: new Date().toISOString(), data });
  const headers = { 'Content-Type': 'application/json' };
  if (process.env.AUTOMATION_SECRET) {
    headers['X-Redmann-Signature'] = crypto.createHmac('sha256', process.env.AUTOMATION_SECRET).update(body).digest('hex');
  }
  background(
    fetch(url, { method: 'POST', headers, body, signal: AbortSignal.timeout(8000) }).then((r) => {
      if (!r.ok) throw new Error(`${event} → HTTP ${r.status}`);
    })
  );
}

/** Flattened booking shape that maps cleanly onto Notion properties / calendar events */
export const bookingPayload = (b) => ({
  id: String(b._id),
  reference: b.reference,
  type: b.type,
  title: b.title,
  category: b.category,
  status: b.status,
  paymentStatus: b.paymentStatus,
  date: b.date,
  time: b.time,
  durationHours: b.durationHours,
  location: b.location,
  clientName: b.client?.name,
  clientEmail: b.client?.email,
  clientPhone: b.client?.phone,
  total: b.pricing?.total,
  deposit: b.pricing?.deposit,
  amountPaid: b.amountPaid,
  requirements: b.requirements,
});
