import { sendMail } from './mailer.js';
import { escapeHtml as e, naira } from '../utils/helpers.js';

const studio = () => process.env.STUDIO_EMAIL;
const site = () => (process.env.CLIENT_URL || '').split(',')[0];

const layout = (title, body) => `
<div style="background:#F2EDE5;padding:32px 16px;font-family:Arial,Helvetica,sans-serif;color:#211B1D">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:6px;overflow:hidden">
    <div style="background:#50121E;padding:20px 28px;color:#F2EDE5;letter-spacing:.18em;font-size:13px">REDMANN STUDIOS</div>
    <div style="padding:28px">
      <h2 style="font-family:Georgia,serif;font-weight:400;color:#50121E;margin:0 0 16px">${title}</h2>
      ${body}
    </div>
    <div style="padding:16px 28px;font-size:12px;color:#A69A91;border-top:1px solid #eee">
      Love in Every Frame. Care in Every Detail. · Lagos, Nigeria · WhatsApp 0806 235 2619
    </div>
  </div>
</div>`;

const row = (k, v) => (v ? `<tr><td style="padding:4px 12px 4px 0;color:#6B2635">${k}</td><td>${e(v)}</td></tr>` : '');
const bookingTable = (b) => `<table style="font-size:14px;margin:12px 0">
  ${row('Reference', b.reference)}${row('Session', b.title)}${row('Date', b.date)}${row('Time', b.time)}
  ${row('Location', b.location)}${b.pricing?.total ? row('Total', naira(b.pricing.total)) : ''}
  ${b.pricing?.deposit ? row('Deposit (' + b.pricing.depositPercent + '%)', naira(b.pricing.deposit)) : ''}
</table>`;
const button = (href, label) =>
  `<p><a href="${href}" style="display:inline-block;background:#50121E;color:#F2EDE5;padding:12px 22px;border-radius:3px;text-decoration:none">${label}</a></p>`;
const payLink = (b) => `${site()}/pay?ref=${encodeURIComponent(b.reference)}&email=${encodeURIComponent(b.client.email)}`;

export function bookingRequested(b) {
  sendMail({
    to: b.client.email,
    subject: `We've received your booking request · ${b.reference}`,
    html: layout(
      `Thank you, ${e(b.client.name.split(' ')[0])}`,
      `<p>Your booking request has been received. We'll confirm availability shortly and send you a link to pay the deposit that secures your date.</p>
       ${bookingTable(b)}<p style="font-size:13px;color:#555">Your booking is not yet confirmed. It is confirmed once availability is checked and the deposit is received.</p>`
    ),
  });
  sendMail({
    to: studio(),
    replyTo: b.client.email,
    subject: `New booking request · ${b.title} · ${b.date}`,
    html: layout('New booking request', `${bookingTable(b)}
      <p>${e(b.client.name)} · ${e(b.client.phone)} · ${e(b.client.email)}</p><p>${e(b.requirements || '')}</p>`),
  });
}

export function bookingApproved(b) {
  sendMail({
    to: b.client.email,
    subject: `Your date is available · pay deposit to secure · ${b.reference}`,
    html: layout(
      'Good news — your date is available',
      `<p>Please pay the ${b.pricing.depositPercent}% deposit to confirm your booking. Dates are only held once the deposit is received.</p>
       ${bookingTable(b)}${button(payLink(b), `Pay deposit · ${naira(b.pricing.deposit - (b.amountPaid || 0))}`)}`
    ),
  });
}

export function bookingStatusChanged(b, note) {
  const messages = {
    declined: 'Unfortunately we are unable to take this booking. We will be in touch about alternatives.',
    cancelled: 'Your booking has been cancelled.',
    completed: 'Thank you for creating with us. Your images are being prepared for delivery.',
  };
  if (!messages[b.status]) return;
  sendMail({
    to: b.client.email,
    subject: `Booking update · ${b.reference}`,
    html: layout('Booking update', `<p>${messages[b.status]}</p>${note ? `<p>${e(note)}</p>` : ''}${bookingTable(b)}`),
  });
}

export function paymentReceived(b, payment) {
  const confirmed = b.status === 'confirmed';
  sendMail({
    to: b.client.email,
    subject: `Payment received · ${b.reference}`,
    html: layout(
      confirmed ? 'Your booking is confirmed' : 'Payment received',
      `<p>We've received your ${payment.kind} payment of <strong>${naira(payment.amount)}</strong>.</p>${bookingTable(b)}
       <p>Amount paid: ${naira(b.amountPaid)} · Outstanding: ${naira(Math.max(0, b.pricing.total - b.amountPaid))}</p>`
    ),
  });
  sendMail({
    to: studio(),
    subject: `Payment ${naira(payment.amount)} · ${b.reference}`,
    html: layout('Payment received', `${bookingTable(b)}<p>${payment.kind} · ${e(payment.reference)} · ${e(payment.channel || '')}</p>`),
  });
}

export function enquiryReceived(q) {
  const isProject = q.kind === 'project';
  sendMail({
    to: q.email,
    subject: isProject ? 'We received your project enquiry' : 'Thanks for reaching out',
    html: layout(
      `Thank you, ${e(q.name.split(' ')[0])}`,
      `<p>${isProject ? "We'll review your project details and come back to you with a tailored quotation." : "We'll get back to you shortly."}</p>
       <p>For anything urgent, WhatsApp us on 0806 235 2619.</p>`
    ),
  });
  sendMail({
    to: studio(),
    replyTo: q.email,
    subject: `New ${isProject ? 'project enquiry' : 'message'} · ${q.service || ''} · ${q.name}`,
    html: layout(isProject ? 'New project enquiry' : 'New contact message', `<table style="font-size:14px">
      ${row('Name', q.name)}${row('Email', q.email)}${row('Phone', q.phone)}${row('Service', q.service)}
      ${row('Date', q.eventDate)}${row('Location', q.location)}${row('Budget', q.budget)}${row('Scope', q.scope)}
    </table><p>${e(q.message || '')}</p>`),
  });
}
