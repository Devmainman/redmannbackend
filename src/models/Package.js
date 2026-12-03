import mongoose from 'mongoose';
import { PACKAGE_KEYS } from '../config/constants.js';

const packageSchema = new mongoose.Schema(
  {
    category: { type: String, enum: PACKAGE_KEYS, required: true },
    tier: { type: String, required: true }, // essential | signature | premium
    name: { type: String, required: true },
    looks: { type: Number, required: true, min: 1 },
    durationHours: { type: Number, required: true, min: 0.5 },
    editedImages: { type: Number, required: true, min: 0 },
    studioPrice: { type: Number, required: true, min: 0 },
    outdoorPrice: { type: Number, required: true, min: 0 },
    description: String,
    order: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);
packageSchema.index({ category: 1, tier: 1 }, { unique: true });

export default mongoose.model('Package', packageSchema);
