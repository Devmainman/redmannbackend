import { Router } from 'express';
import Project from '../models/Project.js';

const router = Router();

router.get('/sitemap.xml', async (_req, res) => {
  const site = (process.env.CLIENT_URL || '').split(',')[0].replace(/\/$/, '');
  const pages = ['', '/portfolio', '/services', '/about', '/bookings', '/contact'];
  const projects = await Project.find({ published: true }).select('slug updatedAt').lean();
  const urls = [
    ...pages.map((p) => `<url><loc>${site}${p}</loc></url>`),
    ...projects.map((p) => `<url><loc>${site}/portfolio/${p.slug}</loc><lastmod>${p.updatedAt.toISOString().slice(0, 10)}</lastmod></url>`),
  ];
  res
    .type('application/xml')
    .send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`);
});

export default router;
