import { Router } from 'express';
import { z } from 'zod';
import User from '../models/User.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';
import { httpError } from '../utils/httpError.js';

const router = Router();
router.use(requireAuth, requirePermission('users'));

router.get('/', async (_req, res) => res.json(await User.find().sort({ createdAt: 1 })));

router.post('/', async (req, res) => {
  const data = z
    .object({ name: z.string().min(2), email: z.string().email(), role: z.enum(ROLES), password: z.string().min(10, 'Use at least 10 characters') })
    .parse(req.body);
  const user = new User({ name: data.name, email: data.email, role: data.role });
  await user.setPassword(data.password);
  await user.save();
  res.status(201).json(user);
});

router.patch('/:id', async (req, res) => {
  const data = z
    .object({ name: z.string().min(2).optional(), role: z.enum(ROLES).optional(), active: z.boolean().optional(), password: z.string().min(10).optional() })
    .parse(req.body);
  const user = await User.findById(req.params.id);
  if (!user) throw httpError(404, 'User not found');
  if (String(user._id) === String(req.user._id) && (data.role && data.role !== 'owner' || data.active === false)) {
    throw httpError(400, 'You cannot demote or deactivate your own account');
  }
  if (data.name) user.name = data.name;
  if (data.role) user.role = data.role;
  if (data.active !== undefined) user.active = data.active;
  if (data.password) await user.setPassword(data.password);
  await user.save();
  res.json(user);
});

export default router;
