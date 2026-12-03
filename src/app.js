import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { connectDB } from './config/db.js';
import { notFound, errorHandler } from './middleware/error.js';
import { UPLOAD_DIR } from './services/images.js';
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import settingsRoutes from './routes/settings.js';
import packageRoutes from './routes/packages.js';
import serviceRoutes from './routes/services.js';
import projectRoutes from './routes/projects.js';
import testimonialRoutes from './routes/testimonials.js';
import bookingRoutes from './routes/bookings.js';
import enquiryRoutes from './routes/enquiries.js';
import paymentRoutes, { paystackWebhook } from './routes/payments.js';
import uploadRoutes from './routes/uploads.js';
import dashboardRoutes from './routes/dashboard.js';
import sitemapRoutes from './routes/sitemap.js';

/**
 * The Express app, with no listen() call. It is used by:
 *  - src/server.js  → local development / traditional hosting
 *  - api/index.js   → Vercel serverless function
 */
const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim().replace(/\/$/, ''))
  .filter(Boolean);

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin(origin, cb) {
      // allow server-to-server calls (no Origin header) and listed sites
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      cb(null, false);
    },
  })
);
app.use(compression());
app.use(morgan(process.env.NODE_ENV === 'production' ? 'tiny' : 'dev'));

// Health check does not need the database
app.get(['/', '/api/health'], (_req, res) => res.json({ ok: true, service: 'redmann-api', time: new Date().toISOString() }));

// Make sure Mongo is connected before any request that needs it.
// On serverless, the connection is created once per warm instance and reused.
app.use(async (_req, _res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    console.error('[db] connection failed:', err.message);
    const e = new Error('Service temporarily unavailable. Please try again shortly.');
    e.status = 503;
    next(e);
  }
});

// Paystack webhook needs the raw body for signature verification
app.post('/api/payments/webhook', express.raw({ type: 'application/json' }), paystackWebhook);
app.use(express.json({ limit: '1mb' }));

// Local-disk uploads (development only; production uses Vercel Blob)
app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '365d', immutable: true }));
app.use('/api', rateLimit({ windowMs: 60 * 1000, limit: 300, standardHeaders: 'draft-8', legacyHeaders: false }));

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/packages', packageRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/testimonials', testimonialRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/enquiries', enquiryRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/', sitemapRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
