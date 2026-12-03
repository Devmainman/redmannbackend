import mongoose from 'mongoose';
import { imageSchema } from './_image.js';

const serviceSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    tagline: String,
    description: String,
    highlights: [String],
    image: imageSchema,
    // standard = bookable packages, custom = quotation, both = has packages and custom options
    bookingType: { type: String, enum: ['standard', 'custom', 'both'], default: 'custom' },
    packageCategory: String, // which package category the "Book" button should preselect
    startingFrom: Number,
    order: { type: Number, default: 0 },
    published: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('Service', serviceSchema);
