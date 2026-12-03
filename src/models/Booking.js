import mongoose from 'mongoose';
import { BOOKING_STATUSES, PAYMENT_STATUSES } from '../config/constants.js';

const paymentSchema = new mongoose.Schema(
  {
    reference: { type: String, required: true },
    kind: { type: String, enum: ['deposit', 'balance'], required: true },
    amount: { type: Number, required: true }, // naira
    status: { type: String, enum: ['pending', 'success', 'failed', 'abandoned', 'amount_mismatch'], default: 'pending' },
    channel: String,
    paidAt: Date,
  },
  { timestamps: true }
);

const historySchema = new mongoose.Schema(
  {
    status: String,
    note: String,
    by: String,
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    reference: { type: String, required: true, unique: true },
    type: { type: String, enum: ['standard', 'custom'], default: 'standard' },
    category: { type: String, required: true }, // portrait | family | prewedding | custom service key
    title: String, // human readable, e.g. "Portrait · Signature · Outdoor"
    package: { type: mongoose.Schema.Types.ObjectId, ref: 'Package' },
    packageSnapshot: {
      name: String,
      looks: Number,
      durationHours: Number,
      editedImages: Number,
    },
    setting: { type: String, enum: ['studio', 'outdoor'] },
    date: String, // YYYY-MM-DD (Africa/Lagos)
    time: String, // HH:mm
    durationHours: { type: Number, default: 1 },
    extraImages: { type: Number, default: 0 },
    client: {
      name: { type: String, required: true },
      email: { type: String, required: true, lowercase: true },
      phone: { type: String, required: true },
    },
    location: String,
    requirements: String,
    pricing: {
      base: Number,
      extras: Number,
      adjustments: { type: Number, default: 0 },
      total: Number,
      depositPercent: Number,
      deposit: Number,
      balance: Number,
      currency: { type: String, default: 'NGN' },
    },
    status: { type: String, enum: BOOKING_STATUSES, default: 'requested' },
    paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: 'unpaid' },
    amountPaid: { type: Number, default: 0 },
    payments: [paymentSchema],
    history: [historySchema],
    enquiry: { type: mongoose.Schema.Types.ObjectId, ref: 'Enquiry' },
    adminNotes: String,
  },
  { timestamps: true }
);
bookingSchema.index({ date: 1, status: 1 });
bookingSchema.index({ 'payments.reference': 1 });

export default mongoose.model('Booking', bookingSchema);
