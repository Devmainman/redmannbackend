import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import Booking from '../models/Booking.js';
import Package from '../models/Package.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { spamGuard } from '../middleware/spam.js';
import { getSettings } from '../services/settings.js';
import { quoteStandard, withDeposit } from '../services/pricing.js';
import { slotsForDate, isSlotFree } from '../services/availability.js';
import { settleBooking } from '../services/payments.js';
import * as emails from '../services/emails.js';
import { emit, bookingPayload } from '../services/automation.js';
import { BOOKING_STATUSES, PACKAGE_CATEGORIES } from '../config/constants.js';
import { httpError } from '../utils/httpError.js';
import { bookingReference, lagosToday, randomCode } from '../utils/helpers.js';

const router = Router();
const submitLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 15, message: { message: 'Too many requests. Please WhatsApp us instead.' } });
const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a date');
const timeStr = z.string().regex(/^\d{2}:\d{2}$/, 'Choose a time');

const addDays = (ymd, n) => {
  const d = new Date(`${ymd}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

export async function newReference() {
  for (let i = 0; i < 5; i++) {
    const ref = bookingReference();
    if (!(await Booking.exists({ reference: ref }))) return ref;
  }
  return `${bookingReference()}${randomCode(2)}`;
}

/* ---------------- Public ---------------- */

router.get('/availability', async (req, res) => {
  const date = dateStr.parse(req.query.date);
  const duration = Number(req.query.duration) || 1;
  const settings = await getSettings();
  const earliest = addDays(lagosToday(), settings.booking.minNoticeDays || 0);
  if (date < earliest) {
    return res.json({ date, earliest, slots: settings.booking.timeSlots.map((time) => ({ time, available: false })) });
  }
  res.json({ date, earliest, slots: await slotsForDate(date, duration, settings) });
});

router.post('/quote', async (req, res) => {
  const { packageId, setting, extraImages } = z
    .object({ packageId: z.string(), setting: z.enum(['studio', 'outdoor']), extraImages: z.coerce.number().int().min(0).max(200).default(0) })
    .parse(req.body);
  const pkg = await Package.findOne({ _id: packageId, active: true });
  if (!pkg) throw httpError(404, 'Package not found');
  res.json(quoteStandard(pkg, setting, extraImages, await getSettings()));
});

const bookingSchema = z.object({
  packageId: z.string().min(1, 'Choose a package'),
  setting: z.enum(['studio', 'outdoor']),
  date: dateStr,
  time: timeStr,
  extraImages: z.coerce.number().int().min(0).max(200).default(0),
  name: z.string().trim().min(2, 'Enter your full name'),
  email: z.string().trim().email('Enter a valid email'),
  phone: z.string().trim().min(7, 'Enter a valid phone number').max(20),
  location: z.string().trim().max(300).optional(),
  requirements: z.string().trim().max(3000).optional(),
  consent: z.literal(true, { message: 'Please accept the booking terms' }),
});

router.post('/', submitLimiter, spamGuard, async (req, res) => {
  const data = bookingSchema.parse(req.body);
  const settings = await getSettings();
  const pkg = await Package.findOne({ _id: data.packageId, active: true });
  if (!pkg) throw httpError(400, 'That package is no longer available');

  const earliest = addDays(lagosToday(), settings.booking.minNoticeDays || 0);
  if (data.date < earliest) throw httpError(400, `Please choose a date from ${earliest} onwards`);
  if (!settings.booking.timeSlots.includes(data.time)) throw httpError(400, 'Please choose one of the listed times');
  if (!(await isSlotFree({ date: data.date, time: data.time, durationHours: pkg.durationHours }, settings))) {
    throw httpError(409, 'Sorry, that time has just been taken. Please choose another slot.');
  }

  const catLabel = PACKAGE_CATEGORIES.find((c) => c.key === pkg.category)?.label.replace(' Photography', '');
  const booking = await Booking.create({
    reference: await newReference(),
    type: 'standard',
    category: pkg.category,
    title: `${catLabel} · ${pkg.name} · ${data.setting === 'outdoor' ? 'Outdoor' : 'Studio'}`,
    package: pkg._id,
    packageSnapshot: { name: pkg.name, looks: pkg.looks, durationHours: pkg.durationHours, editedImages: pkg.editedImages },
    setting: data.setting,
    date: data.date,
    time: data.time,
    durationHours: pkg.durationHours,
    extraImages: data.extraImages,
    client: { name: data.name, email: data.email, phone: data.phone },
    location: data.location,
    requirements: data.requirements,
    pricing: quoteStandard(pkg, data.setting, data.extraImages, settings),
    history: [{ status: 'requested', note: 'Submitted on website', by: 'client' }],
  });

  emails.bookingRequested(booking);
  emit('booking.requested', bookingPayload(booking));
  res.status(201).json({
    reference: booking.reference,
    status: booking.status,
    pricing: booking.pricing,
    title: booking.title,
    date: booking.date,
    time: booking.time,
  });
});

// Lets a client view their booking & pay. Requires reference + matching email.
router.get('/lookup', async (req, res) => {
  const { reference, email } = z.object({ reference: z.string().min(5), email: z.string().email() }).parse(req.query);
  const b = await Booking.findOne({ reference: reference.trim().toUpperCase(), 'client.email': email.trim().toLowerCase() });
  if (!b) throw httpError(404, 'We could not find a booking with that reference and email.');
  res.json({
    reference: b.reference,
    title: b.title,
    type: b.type,
    date: b.date,
    time: b.time,
    location: b.location,
    status: b.status,
    paymentStatus: b.paymentStatus,
    pricing: b.pricing,
    amountPaid: b.amountPaid,
    clientName: b.client.name,
    packageSnapshot: b.packageSnapshot,
    extraImages: b.extraImages,
  });
});

/* ---------------- Admin ---------------- */

router.use(requireAuth, requirePermission('bookings'));

router.get('/', async (req, res) => {
  const { status, paymentStatus, q, from, to } = req.query;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Number(req.query.limit) || 25);
  const filter = {};
  if (status && BOOKING_STATUSES.includes(status)) filter.status = status;
  if (paymentStatus) filter.paymentStatus = String(paymentStatus);
  if (from || to) filter.date = { ...(from ? { $gte: String(from) } : {}), ...(to ? { $lte: String(to) } : {}) };
  if (q) {
    const rx = new RegExp(String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ reference: rx }, { 'client.name': rx }, { 'client.email': rx }, { 'client.phone': rx }, { title: rx }];
  }
  const [items, total] = await Promise.all([
    Booking.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Booking.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
});

router.get('/:id', async (req, res) => {
  const b = await Booking.findById(req.params.id).populate('enquiry');
  if (!b) throw httpError(404, 'Booking not found');
  res.json(b);
});

router.patch('/:id', async (req, res) => {
  const data = z
    .object({
      date: dateStr.optional(),
      time: timeStr.optional(),
      durationHours: z.coerce.number().min(0.5).optional(),
      location: z.string().optional(),
      adminNotes: z.string().optional(),
      requirements: z.string().optional(),
      adjustments: z.coerce.number().optional(), // e.g. location / transport costs
      depositPercent: z.coerce.number().min(0).max(100).optional(),
      baseAmount: z.coerce.number().min(0).optional(),
    })
    .parse(req.body);
  const b = await Booking.findById(req.params.id);
  if (!b) throw httpError(404, 'Booking not found');
  const settings = await getSettings();

  const moving = (data.date && data.date !== b.date) || (data.time && data.time !== b.time) || data.durationHours;
  if (moving && ['approved', 'confirmed'].includes(b.status)) {
    const ok = await isSlotFree(
      { date: data.date || b.date, time: data.time || b.time, durationHours: data.durationHours || b.durationHours, excludeId: b._id },
      settings
    );
    if (!ok) throw httpError(409, 'That date/time clashes with another held booking.');
  }
  for (const k of ['date', 'time', 'durationHours', 'location', 'adminNotes', 'requirements']) if (data[k] !== undefined) b[k] = data[k];

  if (data.adjustments !== undefined || data.depositPercent !== undefined || data.baseAmount !== undefined) {
    b.pricing = withDeposit(
      { base: data.baseAmount ?? b.pricing.base, extras: b.pricing.extras, adjustments: data.adjustments ?? b.pricing.adjustments },
      settings,
      data.depositPercent ?? b.pricing.depositPercent
    );
    settleBooking(b, req.user.name);
  }
  await b.save();
  emit('booking.updated', bookingPayload(b));
  res.json(b);
});

const TRANSITIONS = {
  requested: ['approved', 'declined', 'cancelled'],
  approved: ['confirmed', 'cancelled', 'requested'],
  confirmed: ['completed', 'cancelled'],
  completed: [],
  cancelled: ['requested'],
  declined: ['requested'],
};

router.post('/:id/status', async (req, res) => {
  const { status, note, notify } = z
    .object({ status: z.enum(BOOKING_STATUSES), note: z.string().optional(), notify: z.boolean().default(true) })
    .parse(req.body);
  const b = await Booking.findById(req.params.id);
  if (!b) throw httpError(404, 'Booking not found');
  if (!TRANSITIONS[b.status]?.includes(status)) throw httpError(400, `Cannot move a ${b.status} booking to ${status}`);

  if (status === 'approved' && b.date && b.time) {
    const ok = await isSlotFree({ date: b.date, time: b.time, durationHours: b.durationHours, excludeId: b._id }, await getSettings());
    if (!ok) throw httpError(409, 'This slot clashes with another approved/confirmed booking. Reschedule first.');
  }
  if (status === 'confirmed' && b.amountPaid < b.pricing.deposit) {
    throw httpError(400, 'A booking can only be confirmed once the deposit is paid. Record an offline payment if the client paid by transfer.');
  }

  b.status = status;
  b.history.push({ status, note, by: req.user.name });
  await b.save();

  if (notify) {
    if (status === 'approved') emails.bookingApproved(b);
    else emails.bookingStatusChanged(b, note);
  }
  emit('booking.status_changed', bookingPayload(b));
  res.json(b);
});

// Record a bank transfer / cash payment received outside Paystack
router.post('/:id/payments', async (req, res) => {
  const { amount, kind, note } = z
    .object({ amount: z.coerce.number().positive(), kind: z.enum(['deposit', 'balance']), note: z.string().optional() })
    .parse(req.body);
  const b = await Booking.findById(req.params.id);
  if (!b) throw httpError(404, 'Booking not found');
  if (!['approved', 'confirmed', 'completed'].includes(b.status)) throw httpError(400, 'Approve the booking before recording payments');
  const payment = { reference: `${b.reference}-OFF-${randomCode(4)}`, kind, amount, status: 'success', channel: 'offline', paidAt: new Date() };
  b.payments.push(payment);
  b.history.push({ status: b.status, note: `Offline ${kind} ₦${amount.toLocaleString()} recorded${note ? ': ' + note : ''}`, by: req.user.name });
  settleBooking(b, req.user.name);
  await b.save();
  emails.paymentReceived(b, payment);
  emit('payment.succeeded', { ...bookingPayload(b), payment });
  res.json(b);
});

export default router;
