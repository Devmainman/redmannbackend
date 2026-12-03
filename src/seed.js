/**
 * Seeds packages, services, starter portfolio and the first owner account.
 * Safe to re-run: packages/services are upserted, projects only seeded when empty.
 *   npm run seed            – normal
 *   npm run seed -- --fresh – also wipes sample projects & testimonials
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import Package from './models/Package.js';
import Service from './models/Service.js';
import Project from './models/Project.js';
import Testimonial from './models/Testimonial.js';
import User from './models/User.js';
import { slugify } from './utils/helpers.js';

// Placeholder imagery – replace through the admin dashboard with REDmann's own work.
const ph = (seed, w = 1200, h = 1500, alt = '') => ({
  src: `https://picsum.photos/seed/${seed}/${w}/${h}`,
  srcSet: [480, 960, 1600].map((x) => `https://picsum.photos/seed/${seed}/${x}/${Math.round((x * h) / w)} ${x}w`).join(', '),
  width: w,
  height: h,
  alt,
});

const tiers = [
  { tier: 'essential', name: 'Essential', looks: 1, durationHours: 1, editedImages: 4, order: 1 },
  { tier: 'signature', name: 'Signature', looks: 2, durationHours: 2, editedImages: 7, order: 2 },
  { tier: 'premium', name: 'Premium', looks: 3, durationHours: 3, editedImages: 10, order: 3 },
];
const prices = {
  portrait: [[100000, 150000], [200000, 300000], [300000, 450000]],
  family: [[200000, 250000], [400000, 500000], [600000, 750000]],
  prewedding: [[150000, 200000], [300000, 400000], [450000, 600000]],
};

const services = [
  {
    key: 'portrait-lifestyle',
    title: 'Portrait & Lifestyle Photography',
    tagline: 'You, honestly and beautifully.',
    description:
      'Individual portraits, birthdays, graduations, maternity and family sessions — in our studio or on location. Thoughtful direction that helps you relax so your personality comes through.',
    highlights: ['Individual & family portraits', 'Birthdays & graduations', 'Studio or outdoor', 'Professional retouching'],
    bookingType: 'standard',
    packageCategory: 'portrait',
    startingFrom: 100000,
    image: ph('rm-portrait-svc', 1200, 1500, 'Portrait session'),
    order: 1,
  },
  {
    key: 'fashion-editorial',
    title: 'Fashion & Editorial Photography',
    tagline: 'Concept-led imagery for designers and creatives.',
    description:
      'Lookbooks, campaigns and editorial stories for designers, stylists, magazines and talent. We collaborate on concept, mood and production to create images with intention.',
    highlights: ['Lookbooks & campaigns', 'Editorial stories', 'Creative direction', 'Team coordination'],
    bookingType: 'custom',
    image: ph('rm-fashion-svc', 1200, 1500, 'Fashion editorial'),
    order: 2,
  },
  {
    key: 'weddings',
    title: 'Wedding & Pre-Wedding Photography',
    tagline: 'Your love story, told with care.',
    description:
      'Pre-wedding shoots that capture the anticipation, and wedding-day coverage that preserves every vow, glance and celebration. Pre-wedding packages are bookable online; weddings are quoted individually.',
    highlights: ['Pre-wedding packages', 'Traditional & white weddings', 'Full-day coverage', 'Heirloom albums on request'],
    bookingType: 'both',
    packageCategory: 'prewedding',
    startingFrom: 150000,
    image: ph('rm-wedding-svc', 1200, 1500, 'Wedding couple'),
    order: 3,
  },
  {
    key: 'events',
    title: 'Event Photography',
    tagline: 'The atmosphere, the people, the moments between.',
    description:
      'Birthdays, launches, conferences, dinners and celebrations. Discreet, attentive coverage that tells the full story of your event.',
    highlights: ['Private & corporate events', 'Same-week previews', 'Multi-photographer teams', 'Fast turnaround options'],
    bookingType: 'custom',
    image: ph('rm-events-svc', 1200, 1500, 'Event coverage'),
    order: 4,
  },
  {
    key: 'commercial-corporate',
    title: 'Commercial & Corporate Photography',
    tagline: 'Images that build trust in your brand.',
    description:
      'Product, brand, headshot and workplace photography for businesses that want to look as good as they are. Planned around your brand guidelines and usage needs.',
    highlights: ['Product & brand imagery', 'Executive headshots', 'Workplace & culture', 'Usage licensing'],
    bookingType: 'custom',
    image: ph('rm-commercial-svc', 1200, 1500, 'Commercial photography'),
    order: 5,
  },
  {
    key: 'cinematography',
    title: 'Cinematography & Visual Production',
    tagline: 'Stories in motion.',
    description:
      'Wedding films, brand films, music videos and visual content — from concept and storyboard to shoot, edit and grade.',
    highlights: ['Wedding & event films', 'Brand & campaign films', 'Music videos', 'Editing & colour grading'],
    bookingType: 'custom',
    image: ph('rm-cinema-svc', 1600, 1000, 'Cinematography'),
    order: 6,
  },
];

const sampleProjects = [
  ['Golden Hour, Ikoyi', 'portrait-lifestyle', true],
  ['The Adeyemi Family', 'portrait-lifestyle', true],
  ['Graduation: Tolu', 'portrait-lifestyle', false],
  ['Ivory & Wine Lookbook', 'fashion-editorial', true],
  ['Silhouettes', 'fashion-editorial', false],
  ['Ife & Dami — Pre-Wedding', 'weddings', true],
  ['A Lagos Traditional Wedding', 'weddings', false],
  ['Fortieth in Lekki', 'events', false],
  ['Product Story: Amber Candles', 'commercial-corporate', true],
  ['Leadership Portraits', 'commercial-corporate', false],
  ['Wedding Film: Forever Begins', 'cinematography', true],
];

async function run() {
  await connectDB();
  const fresh = process.argv.includes('--fresh');

  for (const [category, rows] of Object.entries(prices)) {
    for (let i = 0; i < tiers.length; i++) {
      const t = tiers[i];
      await Package.findOneAndUpdate(
        { category, tier: t.tier },
        { $set: { ...t, category, studioPrice: rows[i][0], outdoorPrice: rows[i][1], active: true } },
        { upsert: true }
      );
    }
  }
  console.log('✔ packages');

  for (const s of services) {
    await Service.findOneAndUpdate({ key: s.key }, { $setOnInsert: s }, { upsert: true });
  }
  console.log('✔ services');

  if (fresh) {
    await Project.deleteMany({});
    await Testimonial.deleteMany({});
  }
  if ((await Project.countDocuments()) === 0) {
    await Project.insertMany(
      sampleProjects.map(([title, category, featured], i) => {
        const slug = slugify(title);
        const tall = i % 3 !== 1;
        const images = Array.from({ length: 6 }, (_, k) => ph(`${slug}-${k}`, k % 2 ? 1600 : 1200, k % 2 ? 1067 : 1500, title));
        return {
          title,
          slug,
          category,
          featured,
          order: i,
          summary: 'Sample project — replace with your own work from the admin dashboard.',
          description: 'This placeholder project shows how a portfolio story is laid out. Upload your own images and write about the people and the moment behind them.',
          location: 'Lagos, Nigeria',
          cover: ph(`${slug}-cover`, 1200, tall ? 1500 : 900, title),
          images,
          ...(category === 'cinematography' ? { videoUrl: '' } : {}),
        };
      })
    );
    console.log('✔ sample projects');
  }

  if ((await Testimonial.countDocuments()) === 0) {
    // Left unpublished on purpose: replace with real client words, then publish.
    await Testimonial.insertMany([
      { name: 'Sample client', context: 'Portrait session', quote: 'Replace this with a real client testimonial before publishing.', published: false, order: 1 },
    ]);
    console.log('✔ placeholder testimonial (unpublished)');
  }

  const email = process.env.ADMIN_EMAIL?.toLowerCase();
  if (email && !(await User.exists({ email }))) {
    const owner = new User({ name: process.env.ADMIN_NAME || 'Owner', email, role: 'owner' });
    await owner.setPassword(process.env.ADMIN_PASSWORD);
    await owner.save();
    console.log(`✔ owner account ${email}`);
  }

  await mongoose.disconnect();
  console.log('Done.');
}

run().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});
