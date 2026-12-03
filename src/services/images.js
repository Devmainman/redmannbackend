import path from 'node:path';
import fs from 'node:fs/promises';
import sharp from 'sharp';
import { randomCode } from '../utils/helpers.js';

export const UPLOAD_DIR = path.resolve('uploads');
const WIDTHS = [480, 960, 1600, 2400];

/**
 * Converts an uploaded image into responsive WebP variants.
 * Returns { src, srcSet, width, height } with URLs relative to /uploads.
 * Swap this module for Cloudinary / S3 later without touching the routes.
 */
export async function processImage(buffer, originalName = 'image') {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const base = `${path.parse(originalName).name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'image'}-${Date.now().toString(36)}${randomCode(3).toLowerCase()}`;
  const img = sharp(buffer, { failOn: 'error' }).rotate(); // respect EXIF orientation
  const meta = await img.metadata();
  const maxW = meta.width || 2400;
  const widths = WIDTHS.filter((w) => w < maxW).concat(Math.min(maxW, 2400));
  const unique = [...new Set(widths)];

  const prefix = (process.env.PUBLIC_API_URL || '').replace(/\/$/, '');
  const variants = [];
  for (const w of unique) {
    const file = `${base}-${w}.webp`;
    await img.clone().resize({ width: w, withoutEnlargement: true }).webp({ quality: 82 }).toFile(path.join(UPLOAD_DIR, file));
    variants.push({ w, url: `${prefix}/uploads/${file}` });
  }
  const largest = variants[variants.length - 1];
  const ratio = meta.height && meta.width ? meta.height / meta.width : 1;
  return {
    src: largest.url,
    srcSet: variants.map((v) => `${v.url} ${v.w}w`).join(', '),
    width: largest.w,
    height: Math.round(largest.w * ratio),
    alt: '',
  };
}

/** Removes all variants for an image previously produced by processImage */
export async function deleteImageFiles(image) {
  if (!image?.srcSet) return;
  const files = image.srcSet.split(',').map((s) => s.trim().split(' ')[0]).filter((u) => u.includes('/uploads/'));
  await Promise.all(files.map((u) => fs.unlink(path.join(UPLOAD_DIR, path.basename(u))).catch(() => {})));
}
