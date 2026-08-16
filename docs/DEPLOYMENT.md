# Deployment — Neon + Vercel

The stack is built for this pairing: serverless Postgres (Neon) + Vercel hosting + Vercel Cron.

## Zero-local path (fastest)

The repo ships a `vercel-build` script that Vercel picks up automatically:
`prisma generate → prisma db push → prisma db seed → next build`.
So importing the repo into Vercel with the env vars below **creates the tables and
seeds the data during the first deployment** — no terminal needed. The seed is
idempotent (it skips itself if users already exist), so later deploys don't duplicate data.
Once the schema starts evolving, graduate to real migrations (`prisma migrate dev`
locally once, commit `prisma/migrations/`, and swap `db push` for `migrate deploy`).

## 1 · Database (Neon)

1. Create a project at neon.tech (region: **Singapore** is closest to India).
2. From the dashboard copy **two** connection strings:
   - the **pooled** one (`…-pooler.…neon.tech`) → `DATABASE_URL`
   - the **direct** one → `DIRECT_URL` (Prisma migrations need it)
3. Locally, with both in `.env`:
   ```bash
   npx prisma migrate dev --name init
   npm run db:seed
   ```
   Set a real `SEED_PASSWORD` before seeding anything shared.

## 2 · App (Vercel)

1. Push this repo to **private** GitHub and import it in Vercel (framework auto-detects Next.js;
   `npm run build` already runs `prisma generate`).
2. Add environment variables (Production + Preview):

   | Name | Value |
   |---|---|
   | `DATABASE_URL` | Neon pooled URL |
   | `DIRECT_URL` | Neon direct URL |
   | `AUTH_SECRET` | `openssl rand -base64 32` |
   | `AUTH_TRUST_HOST` | `true` |
   | `NEXT_PUBLIC_APP_URL` | `https://os.yakooha.com` (or the vercel.app URL) |
   | `CRON_SECRET` | long random string |
   | `EMAIL_PROVIDER` / `SMS_PROVIDER` / `WHATSAPP_PROVIDER` | `console` until keys exist |

3. Deploy, then run migrations against production once:
   ```bash
   DATABASE_URL=… DIRECT_URL=… npx prisma migrate deploy
   DATABASE_URL=… DIRECT_URL=… npm run db:seed
   ```
4. (Optional) point `os.yakooha.com` at the project under **Domains**.

## 3 · Cron (reminders + overdue flips)

`vercel.json` already declares:

```json
{ "crons": [{ "path": "/api/cron/reminders", "schedule": "30 3 * * *" }] }
```

The schedule is UTC: `30 3 * * *` = **09:00 IST daily** — the most frequent cadence the
Hobby plan allows. On Pro, change it back to hourly (`0 * * * *`) for tighter reminder
timing. For free hourly pings without Pro, an external scheduler (e.g. a GitHub Actions
scheduled workflow or cron-job.org) can call the same URL with the
`Authorization: Bearer $CRON_SECRET` header.

Vercel calls it on schedule with `Authorization: Bearer $CRON_SECRET` (it injects the env
value automatically). The route: fires due task reminders on their chosen channels, marks
them sent, flips past-due invoices to `OVERDUE`, and notifies owners. Note that with a daily
sweep, a reminder set for e.g. 2 PM fires at the next 9 AM run — hourly (Pro or external
pinger) tightens this. Manual trigger for testing:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://<app>/api/cron/reminders
```

## 4 · Making it *actually* private

A **private repo only hides the code — the deployed URL is public** to anyone who finds it.
The login wall is the primary gate; harden further with either:

- **Vercel Deployment Protection** (Settings → Deployment Protection): password or
  Vercel-account gate in front of every request (plan-dependent), or
- keep it simple: strong `SEED_PASSWORD`, rotate via Settings → Password, and rely on the
  app's auth (all data routes redirect to `/login`; the app is `noindex`).

## 5 · Real delivery providers (when ready)

- **Email — Resend:** verify the sending domain, then
  `EMAIL_PROVIDER=resend`, `RESEND_API_KEY=…`, `EMAIL_FROM="YAKOOHA <billing@yakooha.com>"`.
- **SMS — Twilio:** `SMS_PROVIDER=twilio`, `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`,
  `TWILIO_FROM_SMS=+1…`. (Indian DLT registration applies for local sender IDs.)
- **WhatsApp:** either `WHATSAPP_PROVIDER=twilio` (+`TWILIO_FROM_WHATSAPP="whatsapp:+1…"`)
  or `meta` with `META_WA_TOKEN` + `META_WA_PHONE_ID` (WhatsApp Cloud API).
  **Note:** free-form messages only deliver inside a 24-hour customer session; for cold
  payment nudges, register a template and swap the body in
  `lib/notifications/providers.ts` (single obvious function).

Every send — console or real — is recorded in `NotificationDelivery` with status and error,
visible logic-side and in the DB, so provider issues are diagnosable from day one.

## 6 · Post-deploy checklist

- [ ] Log in as each partner; change all three passwords in Settings
- [ ] Create a task, flip its status, delete it (RBAC toast if not creator/CEO)
- [ ] Raise a draft invoice → mark sent → record a partial payment → send a reminder
      (check the delivery row / server log)
- [ ] Hit the cron URL manually and watch a due reminder fire
- [ ] Confirm `/api/health` returns ok
