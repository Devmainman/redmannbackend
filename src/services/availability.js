import Booking from '../models/Booking.js';
import { HOLDING_STATUSES } from '../config/constants.js';
import { toMinutes } from '../utils/helpers.js';

const overlaps = (aStart, aEnd, bStart, bEnd) => aStart < bEnd && bStart < aEnd;

/** Returns the list of busy [start,end) minute ranges on a date. */
export async function busyRanges(date, excludeId) {
  const q = { date, status: { $in: HOLDING_STATUSES }, time: { $exists: true } };
  if (excludeId) q._id = { $ne: excludeId };
  const bookings = await Booking.find(q).select('time durationHours').lean();
  return bookings.map((b) => {
    const start = toMinutes(b.time);
    return [start, start + Math.round((b.durationHours || 1) * 60)];
  });
}

export async function slotsForDate(date, durationHours, settings) {
  const blocked = (settings.booking.blockedDates || []).includes(date);
  const busy = blocked ? [] : await busyRanges(date);
  const len = Math.round((durationHours || 1) * 60);
  return settings.booking.timeSlots.map((time) => {
    const s = toMinutes(time);
    const available = !blocked && !busy.some(([bs, be]) => overlaps(s, s + len, bs, be));
    return { time, available };
  });
}

export async function isSlotFree({ date, time, durationHours, excludeId }, settings) {
  if ((settings.booking.blockedDates || []).includes(date)) return false;
  const busy = await busyRanges(date, excludeId);
  const s = toMinutes(time);
  const e = s + Math.round((durationHours || 1) * 60);
  return !busy.some(([bs, be]) => overlaps(s, e, bs, be));
}
