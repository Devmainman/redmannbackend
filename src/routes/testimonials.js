import { Router } from 'express';
import { z } from 'zod';
import Testimonial from '../models/Testimonial.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { httpError } from '../utils/httpError.js';

const router = Router();
const schema = z.object({
  name: z.string().min(1),
  context: z.string().optional(),
  quote: z.string().min(5),
  published: z.boolean().optional(),
  order: z.coerce.number().optional(),
});

router.get('/', async (req, res) => {
  const filter = req.query.all === '1' ? {} : { published: true };
  res.json(await Testimonial.find(filter).sort({ order: 1, createdAt: -1 }));
});
router.post('/', requireAuth, requirePermission('content'), async (req, res) => {
  res.status(201).json(await Testimonial.create(schema.parse(req.body)));
});
router.put('/:id', requireAuth, requirePermission('content'), async (req, res) => {
  const t = await Testimonial.findByIdAndUpdate(req.params.id, schema.partial().parse(req.body), { new: true, runValidators: true });
  if (!t) throw httpError(404, 'Testimonial not found');
  res.json(t);
});
router.delete('/:id', requireAuth, requirePermission('content'), async (req, res) => {
  await Testimonial.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

export default router;
