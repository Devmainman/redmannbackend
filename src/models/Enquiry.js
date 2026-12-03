import mongoose from 'mongoose';

const enquirySchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ['project', 'contact'], default: 'project' },
    service: String,
    name: { type: String, required: true },
    email: { type: String, required: true, lowercase: true },
    phone: String,
    eventDate: String,
    location: String,
    scope: String, // project scope / deliverables
    budget: String,
    message: String,
    status: { type: String, enum: ['new', 'reviewing', 'quoted', 'booked', 'closed'], default: 'new' },
    quote: { amount: Number, notes: String, sentAt: Date },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking' },
    adminNotes: String,
  },
  { timestamps: true }
);

export default mongoose.model('Enquiry', enquirySchema);
