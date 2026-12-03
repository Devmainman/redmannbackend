export const PORTFOLIO_CATEGORIES = [
  { key: 'portrait-lifestyle', label: 'Portrait & Lifestyle' },
  { key: 'fashion-editorial', label: 'Fashion & Editorial' },
  { key: 'weddings', label: 'Weddings & Pre-Weddings' },
  { key: 'events', label: 'Events' },
  { key: 'commercial-corporate', label: 'Commercial & Corporate' },
  { key: 'cinematography', label: 'Cinematography & Visual Production' },
];
export const CATEGORY_KEYS = PORTFOLIO_CATEGORIES.map((c) => c.key);

// Standard (bookable) package categories
export const PACKAGE_CATEGORIES = [
  { key: 'portrait', label: 'Portrait Photography' },
  { key: 'family', label: 'Family Photography' },
  { key: 'prewedding', label: 'Pre-Wedding Photography' },
];
export const PACKAGE_KEYS = PACKAGE_CATEGORIES.map((c) => c.key);

// Services that always go through a custom quotation
export const CUSTOM_SERVICES = [
  { key: 'wedding', label: 'Wedding Photography' },
  { key: 'fashion-editorial', label: 'Fashion & Editorial Photography' },
  { key: 'events', label: 'Event Photography' },
  { key: 'commercial-corporate', label: 'Commercial & Corporate Photography' },
  { key: 'cinematography', label: 'Cinematography & Visual Production' },
  { key: 'family-prewedding', label: 'Combined Family & Pre-Wedding' },
  { key: 'other', label: 'Something else' },
];
export const CUSTOM_SERVICE_KEYS = CUSTOM_SERVICES.map((c) => c.key);

export const ROLES = ['owner', 'admin', 'editor', 'bookings'];

// Which roles may do what. Owner can do everything.
export const PERMISSIONS = {
  content: ['owner', 'admin', 'editor'],
  bookings: ['owner', 'admin', 'bookings'],
  settings: ['owner', 'admin'],
  users: ['owner'],
};

// Booking lifecycle. A booking is only "confirmed" once the deposit is paid.
export const BOOKING_STATUSES = ['requested', 'approved', 'confirmed', 'completed', 'cancelled', 'declined'];
export const PAYMENT_STATUSES = ['unpaid', 'deposit_paid', 'paid', 'refunded'];
// Statuses that hold a calendar slot
export const HOLDING_STATUSES = ['approved', 'confirmed'];
