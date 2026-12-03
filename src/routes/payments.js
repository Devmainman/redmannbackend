import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import Booking from '../models/Booking.js';
import { initializeTransaction, verifyTransaction, isValidSignature } from '../services/paystack.js';
import { applyPaystackTransaction } from '../services/payments.js';
import { httpError } from '../utils/httpError.js';
import { randomCode } from '../utils/helpers.js';
import { background } from '../utils/background.js';

const router = Router();
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30 });

router.post('/initialize', limiter, async (req, res) => {
  const { reference, email } = z.object({ reference: z.string().min(5), email: z.string().email() }).parse(req.body);
  const b = await Booking.findOne({ reference: reference.trim().toUpperCase(), 'client.email': email.trim().toLowerCase() });
  if (!b) throw httpError(404, 'Booking not found');

  let kind;
  let amount;
  if (b.status === 'approved') {
    kind = 'deposit';
    amount = b.pricing.deposit - b.amountPaid;
  } else if (b.status === 'confirmed' || b.status === 'completed') {
    kind = 'balance';
    amount = b.pricing.total - b.amountPaid;
  } else if (b.status === 'requested') {
    throw httpError(400, 'We are still checking availability for this booking. You will receive a payment link once your date is approved.');
  } else {
    throw httpError(400, `This booking is ${b.status} and cannot take payments.`);
  }
  if (amount <= 0) throw httpError(400, 'Nothing is due on this booking right now.');

  const payRef = `${b.reference}-${kind === 'deposit' ? 'D' : 'B'}-${randomCode(4)}`;
  const site = (process.env.CLIENT_URL || '').split(',')[0];
  const tx = await initializeTransaction({
    email: b.client.email,
    amount,
    reference: payRef,
    callbackUrl: `${site}/payment/verify`,
    metadata: {
      bookingReference: b.reference,
      kind,
      custom_fields: [{ display_name: 'Booking', variable_name: 'booking', value: b.reference }],
    },
  });
  b.payments.push({ reference: payRef, kind, amount, status: 'pending' });
  await b.save();
  res.json({ authorizationUrl: tx.authorization_url, reference: payRef });
});

// Called by the frontend after Paystack redirects back
router.get('/verify/:reference', limiter, async (req, res) => {
  const tx = await verifyTransaction(req.params.reference);
  const b = await applyPaystackTransaction(tx);
  if (!b) throw httpError(404, 'Payment not linked to a booking');
  res.json({
    paymentStatus: tx.status,
    booking: {
      reference: b.reference,
      title: b.title,
      status: b.status,
      paymentStatus: b.paymentStatus,
      amountPaid: b.amountPaid,
      pricing: b.pricing,
      date: b.date,
      time: b.time,
    },
  });
});

// Paystack webhook – mounted with express.raw() in server.js
export async function paystackWebhook(req, res) {
  if (!Buffer.isBuffer(req.body) || !isValidSignature(req.body, req.headers['x-paystack-signature'])) return res.sendStatus(401);
  let event;
  try {
    event = JSON.parse(req.body.toString('utf8'));
  } catch {
    return res.sendStatus(400);
  }
  res.sendStatus(200); // acknowledge quickly; keep working in the background
  if (event.event === 'charge.success') {
    // re-verify with the API instead of trusting the payload alone
    background(verifyTransaction(event.data.reference).then(applyPaystackTransaction));
  }
}

export default router;
