import Booking from '../models/Booking.js';
import * as emails from './emails.js';
import { emit, bookingPayload } from './automation.js';

/** Recalculate paid totals and move the booking forward. Deposit paid ⇒ confirmed. */
export function settleBooking(booking, by = 'system') {
  const paid = booking.payments.filter((p) => p.status === 'success').reduce((s, p) => s + p.amount, 0);
  booking.amountPaid = paid;
  const { total, deposit } = booking.pricing;
  if (paid >= total && total > 0) booking.paymentStatus = 'paid';
  else if (paid >= deposit && deposit > 0) booking.paymentStatus = 'deposit_paid';
  else booking.paymentStatus = 'unpaid';

  if (booking.status === 'approved' && paid >= deposit && deposit > 0) {
    booking.status = 'confirmed';
    booking.history.push({ status: 'confirmed', note: 'Deposit received', by });
  }
}

/**
 * Apply a verified Paystack transaction. Idempotent: the atomic update only
 * succeeds once per reference, so webhook + redirect verification can race safely.
 */
export async function applyPaystackTransaction(tx) {
  const reference = tx.reference;
  if (tx.status !== 'success') {
    await Booking.updateOne(
      { payments: { $elemMatch: { reference, status: 'pending' } } },
      { $set: { 'payments.$.status': tx.status === 'abandoned' ? 'abandoned' : 'failed' } }
    );
    return Booking.findOne({ 'payments.reference': reference });
  }

  const existing = await Booking.findOne({ 'payments.reference': reference });
  if (!existing) return null;
  const pending = existing.payments.find((p) => p.reference === reference);
  if (pending.status === 'success') return existing;

  if (Math.round(pending.amount * 100) !== Number(tx.amount) || (tx.currency && tx.currency !== 'NGN')) {
    await Booking.updateOne({ 'payments.reference': reference }, { $set: { 'payments.$.status': 'amount_mismatch' } });
    console.error(`[payments] amount mismatch for ${reference}`);
    return Booking.findOne({ 'payments.reference': reference });
  }

  const result = await Booking.updateOne(
    { payments: { $elemMatch: { reference, status: { $ne: 'success' } } } },
    { $set: { 'payments.$.status': 'success', 'payments.$.paidAt': tx.paid_at || new Date(), 'payments.$.channel': tx.channel } }
  );
  const booking = await Booking.findOne({ 'payments.reference': reference });
  if (result.modifiedCount === 0) return booking; // already applied by the other path

  settleBooking(booking, 'paystack');
  await booking.save();
  const payment = booking.payments.find((p) => p.reference === reference);
  emails.paymentReceived(booking, payment);
  emit('payment.succeeded', { ...bookingPayload(booking), payment: { reference, kind: payment.kind, amount: payment.amount, channel: payment.channel } });
  return booking;
}
