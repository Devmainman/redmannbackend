import mongoose from 'mongoose';

export const imageSchema = new mongoose.Schema(
  {
    src: { type: String, required: true },
    srcSet: String,
    width: Number,
    height: Number,
    alt: { type: String, default: '' },
  },
  { _id: false }
);
