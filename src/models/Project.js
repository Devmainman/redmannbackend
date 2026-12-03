import mongoose from 'mongoose';
import { imageSchema } from './_image.js';
import { CATEGORY_KEYS } from '../config/constants.js';

const projectSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true },
    category: { type: String, enum: CATEGORY_KEYS, required: true },
    summary: String,
    description: String,
    client: String,
    location: String,
    shotOn: Date,
    cover: imageSchema,
    images: [imageSchema],
    videoUrl: String, // YouTube / Vimeo link for cinematography
    featured: { type: Boolean, default: false },
    published: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);
projectSchema.index({ published: 1, category: 1, order: 1 });

export default mongoose.model('Project', projectSchema);
