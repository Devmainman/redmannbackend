import { Router } from 'express';
import { z } from 'zod';
import Project from '../models/Project.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { CATEGORY_KEYS } from '../config/constants.js';
import { httpError } from '../utils/httpError.js';
import { slugify, randomCode } from '../utils/helpers.js';
import { deleteImageFiles } from '../services/images.js';

const router = Router();
const image = z.object({ src: z.string(), srcSet: z.string().optional(), width: z.number().optional(), height: z.number().optional(), alt: z.string().optional() });
const schema = z.object({
  title: z.string().min(2),
  slug: z.string().optional(),
  category: z.enum(CATEGORY_KEYS),
  summary: z.string().optional(),
  description: z.string().optional(),
  client: z.string().optional(),
  location: z.string().optional(),
  shotOn: z.coerce.date().nullable().optional(),
  cover: image.nullable().optional(),
  images: z.array(image).optional(),
  videoUrl: z.string().optional(),
  featured: z.boolean().optional(),
  published: z.boolean().optional(),
  order: z.coerce.number().optional(),
});

async function uniqueSlug(title, excludeId) {
  const base = slugify(title) || 'project';
  let slug = base;
  while (await Project.exists({ slug, ...(excludeId ? { _id: { $ne: excludeId } } : {}) })) slug = `${base}-${randomCode(3).toLowerCase()}`;
  return slug;
}

// Public list: ?category=&featured=1&limit=
router.get('/', async (req, res) => {
  const { category, featured, limit, all } = req.query;
  const filter = {};
  if (all !== '1') filter.published = true;
  if (category && CATEGORY_KEYS.includes(category)) filter.category = category;
  if (featured === '1') filter.featured = true;
  const q = Project.find(filter).sort({ featured: -1, order: 1, createdAt: -1 });
  if (limit) q.limit(Math.min(Number(limit) || 12, 100));
  if (all !== '1') q.select('-description');
  res.json(await q);
});

router.get('/:slug', async (req, res) => {
  const project = await Project.findOne({ slug: req.params.slug, published: true });
  if (!project) throw httpError(404, 'Project not found');
  res.json(project);
});

router.get('/id/:id', requireAuth, requirePermission('content'), async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) throw httpError(404, 'Project not found');
  res.json(project);
});

router.post('/', requireAuth, requirePermission('content'), async (req, res) => {
  const data = schema.parse(req.body);
  data.slug = await uniqueSlug(data.slug || data.title);
  if (!data.cover && data.images?.length) data.cover = data.images[0];
  res.status(201).json(await Project.create(data));
});

router.put('/:id', requireAuth, requirePermission('content'), async (req, res) => {
  const data = schema.partial().parse(req.body);
  const project = await Project.findById(req.params.id);
  if (!project) throw httpError(404, 'Project not found');
  if (data.slug !== undefined) data.slug = await uniqueSlug(data.slug || data.title || project.title, project._id);
  // clean up files for images that were removed
  if (data.images) {
    const keep = new Set([...data.images.map((i) => i.src), data.cover?.src ?? project.cover?.src]);
    await Promise.all(project.images.filter((i) => !keep.has(i.src)).map(deleteImageFiles));
  }
  Object.assign(project, data);
  if (!project.cover && project.images.length) project.cover = project.images[0];
  await project.save();
  res.json(project);
});

router.delete('/:id', requireAuth, requirePermission('content'), async (req, res) => {
  const project = await Project.findByIdAndDelete(req.params.id);
  if (project) await Promise.all([project.cover, ...project.images].map(deleteImageFiles));
  res.json({ ok: true });
});

export default router;
