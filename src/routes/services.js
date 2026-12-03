import { Router } from 'express';
import { z } from 'zod';
import Service from '../models/Service.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { httpError } from '../utils/httpError.js';
import { slugify } from '../utils/helpers.js';

const router = Router();
const image = z.object({ src: z.string(), srcSet: z.string().optional(), width: z.number().optional(), height: z.number().optional(), alt: z.string().optional() });
const schema = z.object({
  key: z.string().optional(),
  title: z.string().min(2),
  tagline: z.string().optional(),
  description: z.string().optional(),
  highlights: z.array(z.string()).optional(),
  image: image.nullable().optional(),
  bookingType: z.enum(['standard', 'custom', 'both']).optional(),
  packageCategory: z.string().optional(),
  startingFrom: z.coerce.number().nullable().optional(),
  order: z.coerce.number().optional(),
  published: z.boolean().optional(),
});

router.get('/', async (req, res) => {
  const filter = req.query.all === '1' ? {} : { published: true };
  res.json(await Service.find(filter).sort({ order: 1 }));
});

router.post('/', requireAuth, requirePermission('content'), async (req, res) => {
  const data = schema.parse(req.body);
  res.status(201).json(await Service.create({ ...data, key: data.key || slugify(data.title) }));
});

router.put('/:id', requireAuth, requirePermission('content'), async (req, res) => {
  const svc = await Service.findByIdAndUpdate(req.params.id, schema.partial().parse(req.body), { new: true, runValidators: true });
  if (!svc) throw httpError(404, 'Service not found');
  res.json(svc);
});

router.delete('/:id', requireAuth, requirePermission('content'), async (req, res) => {
  await Service.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

export default router;
