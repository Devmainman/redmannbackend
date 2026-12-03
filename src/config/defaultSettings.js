import { IMG } from './sampleContent.js';

// Editable site content & business rules. Stored in Mongo as one "site" document;
// anything missing falls back to these defaults.
export const defaultSettings = {
  hero: {
    eyebrow: 'Photography · Cinematography · Creative Production',
    title: 'Love in Every Frame.',
    subtitle: 'Care in Every Detail.',
    image: IMG.coralBride, // placeholder – replace in Admin → Site settings
  },
  intro:
    'REDmann Studios is a Lagos-based photography and cinematography house. We believe every person, moment and story deserves thoughtful attention — whether it is a graduation, a growing family, a wedding or a carefully crafted campaign.',
  philosophy: {
    title: 'Love & Timelessness',
    body:
      'The value of a story is not determined by background, status or influence. Every client is valued. Every project receives intentional attention — from the first conversation to the final delivered frame.',
  },
  about: {
    image: IMG.headwrapSmile, // placeholder
    story:
      'REDmann Studios began with a simple conviction: that photographs are not just images, but keepsakes of who we were and who we loved. What started as a camera and a commitment to doing honest work has grown into a creative studio serving families, couples, brands and storytellers across Lagos and beyond.',
    approach:
      'We plan with you, listen closely, and direct gently. On the day, we create space for real moments to unfold. Afterwards, we take time selecting and refining each frame so that what you receive feels timeless — not trendy.',
    values: [
      { title: 'Love & Care', text: 'Every interaction begins with genuine care for the people in front of the lens.' },
      { title: 'Excellence', text: 'Intentional craft in lighting, direction, editing and delivery.' },
      { title: 'Authenticity', text: 'Real moments and honest emotion over forced perfection.' },
      { title: 'Creativity', text: 'Thoughtful concepts shaped around your story, not a template.' },
      { title: 'Timelessness', text: 'Images designed to feel as meaningful in twenty years as they do today.' },
      { title: 'Reliability', text: 'Clear communication, on-time arrival and dependable delivery.' },
    ],
  },
  contact: {
    email: 'bookredmann@gmail.com',
    phone: '08062352619',
    whatsapp: '2348062352619',
    instagram: 'redmannstudio',
    location: 'Lagos, Nigeria',
  },
  pricing: {
    depositPercent: 70,
    extraImagePrice: 10000,
    familySurchargePerLook: 100000,
    preweddingSurchargePerLook: 50000,
    notes: [
      'A 70% deposit secures your booking; the remaining 30% is payable according to agreed booking terms.',
      'Bookings are subject to date availability and confirmation.',
      'Location, transportation and other applicable location expenses are charged separately.',
      'Combining family and pre-wedding photography requires an individual quotation.',
      'Additional edited images cost ₦10,000 per image.',
    ],
  },
  booking: {
    timeSlots: ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'],
    blockedDates: [],
    minNoticeDays: 2,
  },
  seo: {
    title: 'REDmann Studios — Photography & Cinematography in Lagos',
    description:
      'REDmann Studios is a premium photography and cinematography studio in Lagos, Nigeria. Portraits, families, pre-weddings, weddings, events, fashion and commercial production.',
  },
};
