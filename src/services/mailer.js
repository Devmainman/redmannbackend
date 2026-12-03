import nodemailer from 'nodemailer';
import { background } from '../utils/background.js';

let transporter = null;
if (process.env.SMTP_HOST) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
}

/**
 * Sends after the response (kept alive on Vercel via waitUntil).
 * Never throws – a failed email must not fail a booking.
 */
export function sendMail({ to, subject, html, replyTo }) {
  if (!to) return Promise.resolve();
  if (!transporter) {
    console.log(`[mail:dev] → ${to} | ${subject}`);
    return Promise.resolve();
  }
  return background(transporter.sendMail({ from: process.env.MAIL_FROM, to, subject, html, replyTo }));
}
