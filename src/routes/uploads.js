import { Router } from 'express';
import multer from 'multer';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { processImage } from '../services/images.js';
import { httpError } from '../utils/httpError.js';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  // Vercel caps request bodies at 4.5 MB, so the admin compresses images in the
  // browser and sends them one at a time.
  limits: { fileSize: 4_400_000, files: 5 },
  fileFilter: (_req, file, cb) =>
    /^image\/(jpeg|png|webp|avif|heic|heif|tiff)$/.test(file.mimetype) ? cb(null, true) : cb(httpError(400, `Unsupported file type: ${file.originalname}`)),
});

router.post('/', requireAuth, requirePermission('content'), upload.array('images', 5), async (req, res) => {
  if (!req.files?.length) throw httpError(400, 'No images received');
  const images = [];
  for (const f of req.files) images.push(await processImage(f.buffer, f.originalname));
  res.status(201).json(images);
});

export default router;
