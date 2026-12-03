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
- Uploaded images are re-encoded by `sharp` (EXIF stripped) into responsive WebP sizes and stored in Vercel Blob (or `./uploads` locally)

## Deploying to Vercel

The app is split so the same code runs both locally and on Vercel:

| File | Role |
|---|---|
| `src/app.js` | The Express app (no `listen`) |
| `src/server.js` | Local / VPS entry: `npm run dev` |
| `api/index.js` | Vercel serverless entry |
| `vercel.json` | Sends every path (`/api/*`, `/sitemap.xml`) to the function; 60 s max duration |

**Steps**
1. **Import the repo** at vercel.com → Add New → Project → `redmannbackend`. Framework preset: **Other**. Leave the build command empty.
2. **Storage → Create → Blob**, then connect it to this project. This adds `BLOB_READ_WRITE_TOKEN`, so uploaded portfolio images go to Blob instead of the temporary disk.
3. **Settings → Environment Variables** (Production):
   | Variable | Value |
   |---|---|
   | `MONGO_URI` | Atlas connection string (production database user) |
   | `JWT_SECRET` | long random string (`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`) |
   | `CLIENT_URL` | the frontend URL(s), comma separated, e.g. `https://redmannstudios.com,https://www.redmannstudios.com` |
   | `NODE_ENV` | `production` |
   | `NODEJS_HELPERS` | `0`, so Express reads raw request bodies itself (needed for the Paystack webhook signature check) |
   | `STUDIO_EMAIL`, `MAIL_FROM`, `SMTP_*` | email settings |
   | `PAYSTACK_SECRET_KEY`, `PAYSTACK_PUBLIC_KEY` | Paystack keys |
   | `AUTOMATION_WEBHOOK_URL`, `AUTOMATION_SECRET` | Make/Zapier (optional) |
4. **MongoDB Atlas → Network Access:** allow `0.0.0.0/0`. Vercel functions have no fixed IP, so rely on a strong database password.
5. **Deploy**, then open `https://<project>.vercel.app/api/health`; it should return `{"ok":true}`.
6. **Seed once**, from your computer: put the production `MONGO_URI` in `.env`, then run `npm run seed`.
7. **Paystack dashboard → Webhook URL:** `https://<api-domain>/api/payments/webhook`.
8. **Frontend:** set `VITE_API_URL=https://<api-domain>` in the website's Vercel project and redeploy.

**Serverless behaviour already handled**
- The Mongo connection is cached per warm instance, with a small pool (`maxPoolSize: 10`).
- Emails, automation webhooks and Paystack webhook processing use `waitUntil`, so they finish after the response is sent.
- Site settings are cached for only 30 s, so a change made in the admin reaches every instance quickly.
- Uploads are limited to 4.4 MB per request (Vercel's limit is 4.5 MB). The admin resizes photos to 2400 px in the browser and uploads them one at a time.
- Rate limits are kept in memory per instance, so they are approximate on Vercel. For strict limits, add Upstash Redis.

## General production checklist
- MongoDB Atlas: create a dedicated database user for production and enable backups
- Create all accounts (Atlas, Vercel, Paystack, domain, Make, Google) under REDmann's business email
- To host on a VPS/Render instead, run `npm start`. Images go to `./uploads` unless `BLOB_READ_WRITE_TOKEN` is set
