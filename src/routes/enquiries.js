import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import Enquiry from '../models/Enquiry.js';
import Booking from '../models/Booking.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { spamGuard } from '../middleware/spam.js';
import { getSettings } from '../services/settings.js';
import { withDeposit } from '../services/pricing.js';
import * as emails from '../services/emails.js';
import { emit, bookingPayload } from '../services/automation.js';
import { CUSTOM_SERVICES } from '../config/constants.js';
import { httpError } from '../utils/httpError.js';
import { newReference } from './bookings.js';

const router = Router();
const limiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 15, message: { message: 'Too many requests. Please WhatsApp us instead.' } });

const schema = z.object({
  kind: z.enum(['project', 'contact']).default('project'),
  service: z.string().max(80).optional(),
  name: z.string().trim().min(2, 'Enter your name'),
  email: z.string().trim().email('Enter a valid email'),
  phone: z.string().trim().max(20).optional(),
  eventDate: z.string().max(40).optional(),
  location: z.string().trim().max(300).optional(),
  scope: z.string().trim().max(3000).optional(),
  budget: z.string().trim().max(100).optional(),
  message: z.string().trim().max(5000).optional(),
});

router.post('/', limiter, spamGuard, async (req, res) => {
  const data = schema.parse(req.body);
  if (data.kind === 'contact' && !data.message) throw httpError(400, 'Please include a message');
  if (data.kind === 'project' && !data.service) throw httpError(400, 'Please choose a service');
  const enquiry = await Enquiry.create(data);
  emails.enquiryReceived(enquiry);
  emit('enquiry.created', {
    id: String(enquiry._id),
    kind: enquiry.kind,
    service: CUSTOM_SERVICES.find((s) => s.key === enquiry.service)?.label || enquiry.service,
    name: enquiry.name,
    email: enquiry.email,
    phone: enquiry.phone,
    eventDate: enquiry.eventDate,
    location: enquiry.location,
    scope: enquiry.scope,
    budget: enquiry.budget,
    message: enquiry.message,
  });
  res.status(201).json({ ok: true, id: enquiry._id });
});

router.use(requireAuth, requirePermission('bookings'));

router.get('/', async (req, res) => {
  const { status, kind } = req.query;
  const filter = {};
  if (status) filter.status = String(status);
  if (kind) filter.kind = String(kind);
  res.json(await Enquiry.find(filter).sort({ createdAt: -1 }).limit(300));
});

router.patch('/:id', async (req, res) => {
  const data = z
    .object({
      status: z.enum(['new', 'reviewing', 'quoted', 'booked', 'closed']).optional(),
      adminNotes: z.string().optional(),
      quote: z.object({ amount: z.coerce.number().min(0), notes: z.string().optional() }).optional(),
    })
    .parse(req.body);
  const q = await Enquiry.findById(req.params.id);
  if (!q) throw httpError(404, 'Enquiry not found');
  if (data.quote) {
    q.quote = { ...data.quote, sentAt: new Date() };
    if (q.status === 'new' || q.status === 'reviewing') q.status = 'quoted';
  }
  if (data.status) q.status = data.status;
  if (data.adminNotes !== undefined) q.adminNotes = data.adminNotes;
  await q.save();
  res.json(q);
});

// Turn an accepted quotation into a booking so the client can pay the deposit online.
router.post('/:id/convert', async (req, res) => {
  const data = z
    .object({
      title: z.string().min(2),
      amount: z.coerce.number().positive(),
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal('')),
      time: z.string().regex(/^\d{2}:\d{2}$/).optional().or(z.literal('')),
      durationHours: z.coerce.number().min(0.5).default(4),
      location: z.string().optional(),
      sendPaymentLink: z.boolean().default(true),
    })
    .parse(req.body);
  const q = await Enquiry.findById(req.params.id);
  if (!q) throw httpError(404, 'Enquiry not found');
  if (q.booking) throw httpError(400, 'This enquiry already has a booking');
  const settings = await getSettings();

  const booking = await Booking.create({
    reference: await newReference(),
    type: 'custom',
    category: q.service || 'custom',
    title: data.title,
    date: data.date || undefined,
    time: data.time || undefined,
    durationHours: data.durationHours,
    client: { name: q.name, email: q.email, phone: q.phone || '-' },
    location: data.location || q.location,
    requirements: [q.scope, q.message].filter(Boolean).join('\n\n'),
    pricing: withDeposit({ base: data.amount }, settings),
    status: 'approved',
    enquiry: q._id,
    history: [{ status: 'approved', note: 'Created from accepted quotation', by: req.user.name }],
  });
  q.booking = booking._id;
  q.status = 'booked';
  q.quote = { ...(q.quote?.toObject?.() || {}), amount: data.amount };
  await q.save();
  if (data.sendPaymentLink) emails.bookingApproved(booking);
  emit('booking.status_changed', bookingPayload(booking));
  res.status(201).json(booking);
});

router.delete('/:id', async (req, res) => {
  await Enquiry.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

export default router;
