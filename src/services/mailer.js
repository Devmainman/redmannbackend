import nodemailer from 'nodemailer';

let transporter = null;
if (process.env.SMTP_HOST) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
}

/** Fire-and-forget email. Never throws – a failed email must not fail a booking. */
export async function sendMail({ to, subject, html, replyTo }) {
  if (!to) return;
  if (!transporter) {
    console.log(`[mail:dev] → ${to} | ${subject}`);
    return;
  }
  try {
    await transporter.sendMail({ from: process.env.MAIL_FROM, to, subject, html, replyTo });
  } catch (err) {
    console.error('[mail] failed:', err.message);
  }
}
