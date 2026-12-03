import { Router } from 'express';
import multer from 'multer';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { processImage } from '../services/images.js';
import { httpError } from '../utils/httpError.js';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024, files: 20 },
  fileFilter: (_req, file, cb) =>
    /^image\/(jpeg|png|webp|avif|heic|heif|tiff)$/.test(file.mimetype) ? cb(null, true) : cb(httpError(400, `Unsupported file type: ${file.originalname}`)),
});

router.post('/', requireAuth, requirePermission('content'), upload.array('images', 20), async (req, res) => {
  if (!req.files?.length) throw httpError(400, 'No images received');
  const images = [];
  for (const f of req.files) images.push(await processImage(f.buffer, f.originalname));
  res.status(201).json(images);
});

export default router;
