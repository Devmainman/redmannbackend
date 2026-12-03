import { Router } from 'express';
import Booking from '../models/Booking.js';
import Enquiry from '../models/Enquiry.js';
import Project from '../models/Project.js';
import { requireAuth } from '../middleware/auth.js';
import { lagosToday } from '../utils/helpers.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (_req, res) => {
  const today = lagosToday();
  const [byStatus, newEnquiries, upcoming, revenue, projects] = await Promise.all([
    Booking.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Enquiry.countDocuments({ status: 'new' }),
    Booking.find({ status: { $in: ['approved', 'confirmed'] }, date: { $gte: today } }).sort({ date: 1, time: 1 }).limit(8),
    Booking.aggregate([
      { $unwind: '$payments' },
      { $match: { 'payments.status': 'success' } },
      { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$payments.paidAt', timezone: 'Africa/Lagos' } }, total: { $sum: '$payments.amount' } } },
      { $sort: { _id: -1 } },
      { $limit: 6 },
    ]),
    Project.countDocuments(),
  ]);
  res.json({
    bookings: Object.fromEntries(byStatus.map((s) => [s._id, s.count])),
    newEnquiries,
    upcoming,
    revenueByMonth: revenue.reverse(),
    projects,
  });
});

export default router;
