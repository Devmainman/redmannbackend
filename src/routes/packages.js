import { Router } from 'express';
import { z } from 'zod';
import Package from '../models/Package.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { PACKAGE_KEYS } from '../config/constants.js';
import { httpError } from '../utils/httpError.js';

const router = Router();
const schema = z.object({
  category: z.enum(PACKAGE_KEYS),
  tier: z.string().min(1),
  name: z.string().min(1),
  looks: z.coerce.number().int().min(1),
  durationHours: z.coerce.number().min(0.5),
  editedImages: z.coerce.number().int().min(0),
  studioPrice: z.coerce.number().min(0),
  outdoorPrice: z.coerce.number().min(0),
  description: z.string().optional(),
  order: z.coerce.number().optional(),
  active: z.boolean().optional(),
});

router.get('/', async (req, res) => {
  const filter = req.query.all === '1' ? {} : { active: true };
  res.json(await Package.find(filter).sort({ category: 1, order: 1 }));
});

router.post('/', requireAuth, requirePermission('content'), async (req, res) => {
  res.status(201).json(await Package.create(schema.parse(req.body)));
});

router.put('/:id', requireAuth, requirePermission('content'), async (req, res) => {
  const pkg = await Package.findByIdAndUpdate(req.params.id, schema.partial().parse(req.body), { new: true, runValidators: true });
  if (!pkg) throw httpError(404, 'Package not found');
  res.json(pkg);
});

router.delete('/:id', requireAuth, requirePermission('content'), async (req, res) => {
  // soft-delete so existing bookings keep their reference
  await Package.findByIdAndUpdate(req.params.id, { active: false });
  res.json({ ok: true });
});

export default router;
