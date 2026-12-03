import path from 'node:path';
import fs from 'node:fs/promises';
import sharp from 'sharp';
import { put, del } from '@vercel/blob';
import { randomCode } from '../utils/helpers.js';

export const UPLOAD_DIR = path.resolve('uploads');
const WIDTHS = [480, 960, 1600, 2400];

// Vercel's filesystem is read-only and temporary, so production stores images in
// Vercel Blob (enabled automatically when BLOB_READ_WRITE_TOKEN is set).
const useBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);
const isBlobUrl = (u) => /\.blob\.vercel-storage\.com\//.test(u);

async function store(name, buffer) {
  if (useBlob()) {
    const { url } = await put(`portfolio/${name}`, buffer, {
      access: 'public',
      contentType: 'image/webp',
      addRandomSuffix: false,
      cacheControlMaxAge: 60 * 60 * 24 * 365,
    });
    return url;
  }
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, name), buffer);
  const prefix = (process.env.PUBLIC_API_URL || '').replace(/\/$/, '');
  return `${prefix}/uploads/${name}`;
}

/**
 * Converts an uploaded image into responsive WebP variants.
 * Returns { src, srcSet, width, height, alt }.
 */
export async function processImage(buffer, originalName = 'image') {
  const base = `${path.parse(originalName).name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'image'}-${Date.now().toString(36)}${randomCode(3).toLowerCase()}`;
  const img = sharp(buffer, { failOn: 'error' }).rotate(); // respect EXIF orientation, strips metadata
  const meta = await img.metadata();
  const maxW = Math.min(meta.width || 2400, 2400);
  const widths = [...new Set(WIDTHS.filter((w) => w < maxW).concat(maxW))];

  const variants = await Promise.all(
    widths.map(async (w) => {
      const out = await img.clone().resize({ width: w, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
      return { w, url: await store(`${base}-${w}.webp`, out) };
    })
  );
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

/** Removes all stored variants for an image previously produced by processImage */
export async function deleteImageFiles(image) {
  if (!image?.srcSet) return;
  const urls = image.srcSet.split(',').map((s) => s.trim().split(' ')[0]);
  const blobUrls = urls.filter(isBlobUrl);
  const localUrls = urls.filter((u) => u.includes('/uploads/'));
  if (blobUrls.length && useBlob()) await del(blobUrls).catch((e) => console.error('[blob] delete failed', e.message));
  await Promise.all(localUrls.map((u) => fs.unlink(path.join(UPLOAD_DIR, path.basename(u))).catch(() => {})));
}
