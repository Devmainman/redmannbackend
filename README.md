# REDmann Studios — API (Node.js · Express · MongoDB)

Backend for the REDmann Studios website: portfolio, services, packages, bookings,
enquiries, Paystack payments, team access, and automation hooks for Notion and Google Calendar.

## Quick start

```bash
npm install
cp .env.example .env     # fill in values
npm run seed             # packages, services, sample portfolio, owner account
npm run dev              # http://localhost:5050
```

`npm run seed -- --fresh` wipes the sample projects and testimonials and seeds them again.

## Architecture

```
React site (redmannstudio)  ──►  Express API  ──►  MongoDB Atlas   (source of truth)
                                     │
                                     ├──► Paystack        (deposits / balances, webhook)
                                     ├──► SMTP email      (client + studio notifications)
                                     └──► Make/Zapier webhook ──► Notion (CRM) + Google Calendar
```

**Why this shape:** MongoDB is the booking engine, so availability checks, pricing and payment state
stay fast, consistent and under REDmann's control. Notion is the *internal* workspace. It is fed
one way through a single automation webhook, so a Notion outage or schema change can never break
public bookings.

## Booking lifecycle

| Status      | Meaning                                                              | Holds the slot? |
|-------------|----------------------------------------------------------------------|-----------------|
| `requested` | Client submitted the form. **Not confirmed.**                        | No              |
| `approved`  | Studio checked availability; the client is emailed a payment link   | Yes             |
| `confirmed` | Deposit received (Paystack, or recorded transfer). Set automatically | Yes             |
| `completed` | Session delivered                                                    | –               |
| `cancelled` / `declined` |                                                         | No              |

Prices are always calculated on the server from the database. Prices sent by the browser are ignored.

Custom projects (weddings, events, fashion, commercial, film) arrive as **Enquiries**. The admin
records a quote, then clicks **Create booking & send payment link**. This creates an `approved`
custom booking with a 70% deposit link.

## Payments (Paystack)

1. Add `PAYSTACK_SECRET_KEY` (start with `sk_test_…`).
2. In the Paystack dashboard, set the webhook URL to `https://<api-domain>/api/payments/webhook`.
3. The callback URL is set automatically to `<CLIENT_URL>/payment/verify`.

Each payment is verified with the Paystack API before it is applied. The amount and currency are
checked, and the update is idempotent, so the redirect and the webhook can safely arrive together.
Bank transfers and cash can be recorded in the admin with **Record transfer / cash**.

## Automation webhook (Notion + Google Calendar)

Set `AUTOMATION_WEBHOOK_URL` to a Make (or Zapier) "Custom webhook" URL. Events are POSTed as JSON:

```json
{ "event": "booking.status_changed", "at": "2026-12-03T10:00:00Z", "data": { "reference": "RMS-…", "status": "confirmed", "date": "2026-12-20", "time": "10:00", "durationHours": 2, "clientName": "…", "total": 200000, "amountPaid": 140000, "…": "…" } }
```

Events: `enquiry.created`, `booking.requested`, `booking.updated`, `booking.status_changed`, `payment.succeeded`.
If `AUTOMATION_SECRET` is set, every request carries `X-Redmann-Signature` (HMAC-SHA256 of the body).

Suggested Make scenario (router on `event`):
- `enquiry.created` → Notion **Leads & Enquiries**: create page
- `booking.requested` → Notion **Bookings**: create page (Status = Requested)
- `booking.status_changed` → Notion **Bookings**: search by Reference → update. When status is `approved` or `confirmed`, also create or update a Google Calendar event (date + time + duration)
- `payment.succeeded` → Notion **Finance**: create entry; update **Bookings**

## Roles

| Role       | Access                                               |
|------------|------------------------------------------------------|
| `owner`    | Everything, including the team                       |
| `admin`    | Everything except managing team members              |
| `editor`   | Portfolio, services, packages, testimonials, uploads |
| `bookings` | Bookings, enquiries, payments                        |

## Security notes
- Helmet, CORS allow-list (`CLIENT_URL`), rate limits on login and public forms, honeypot and timing spam check
- Passwords hashed with bcrypt; JWT auth; role checks on every admin route
- Uploaded images are re-encoded by `sharp` (EXIF stripped) into responsive WebP sizes

## Deployment checklist
- Host: Render / Railway / a VPS (Node 20+). Persistent disk for `/uploads`, or swap `src/services/images.js` for Cloudinary/S3
- Set `NODE_ENV=production`, real `CLIENT_URL`, `PUBLIC_API_URL`, a long random `JWT_SECRET`, SMTP and Paystack live keys
- MongoDB Atlas: create a dedicated database user for production, restrict network access, and enable backups
- Create all accounts (Atlas, Paystack, hosting, domain, Make, Google) under REDmann's business email
