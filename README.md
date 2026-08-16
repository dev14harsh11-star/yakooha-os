# YAKOOHA OS

Internal operating system for **YAKOOHA** — a three-partner design & technology studio.
One place for tasks, clients, projects, meetings (with MOM → task conversion), invoices,
payments, expenses, revenue, and notifications. Built to be *actually used daily*, not demoed.

- **Stack:** Next.js 15 (App Router, Server Actions) · TypeScript · Tailwind · PostgreSQL · Prisma · Auth.js v5 · Zod
- **Timezone/currency:** everything renders in IST and INR.
- **Design:** editorial, print-inspired — numbered sections, hairline rules, off-white paper, one ultramarine accent.

---

## Quickstart (local)

Requires **Node 20+** and a **PostgreSQL** database (local Postgres or a free [Neon](https://neon.tech) project).

```bash
cp .env.example .env        # fill DATABASE_URL, DIRECT_URL, AUTH_SECRET
npm install
npx prisma migrate dev --name init
npm run db:seed
npm run dev                 # http://localhost:3000
```

Generate a session secret with `openssl rand -base64 32` → `AUTH_SECRET`.

### Login (seeded)

| Partner | Email | Role |
|---|---|---|
| Harsh Pandey | `harsh@yakooha.com` | CEO |
| Yash Sharma | `yash@yakooha.com` | Co-founder |
| Kunal Verma | `kunal@yakooha.com` | Co-founder |

Password for all three: value of `SEED_PASSWORD`, default **`yakooha-dev-2026`**.
Change passwords from **Settings → Password** after first login.

The seed refuses to run twice (it checks for existing users), and all seeded dates are
relative to *today*, so the dashboard always shows live-looking overdue invoices, tasks
due today, and a partner sync this evening.

---

## Environment

| Variable | Required | Notes |
|---|---|---|
| `DATABASE_URL` | ✅ | Pooled connection string (Neon: the `-pooler` URL) |
| `DIRECT_URL` | ✅ | Direct (non-pooled) — used by Prisma migrations |
| `AUTH_SECRET` | ✅ | Session encryption secret |
| `AUTH_TRUST_HOST` | ✅ | `true` |
| `NEXT_PUBLIC_APP_URL` | ✅ | `http://localhost:3000` locally |
| `SEED_PASSWORD` | – | Partner password used by `db:seed` |
| `CRON_SECRET` | prod | Bearer token protecting `/api/cron/reminders` |
| `EMAIL_PROVIDER` | – | `console` (default) or `resend` + `RESEND_API_KEY`, `EMAIL_FROM` |
| `SMS_PROVIDER` | – | `console` or `twilio` + `TWILIO_ACCOUNT_SID/AUTH_TOKEN/FROM_SMS` |
| `WHATSAPP_PROVIDER` | – | `console`, `twilio` (+`TWILIO_FROM_WHATSAPP`) or `meta` (+`META_WA_TOKEN`, `META_WA_PHONE_ID`) |

**No fake functionality:** with `console` providers, every email/SMS/WhatsApp send is a real
code path that prints the full message to the server log and records a `NotificationDelivery`
row — swap the env values and the same path hits Resend/Twilio/Meta.

---

## What works (v1)

- **Auth & RBAC** — credentials login (bcrypt), JWT sessions, login rate-limiting; permissions enforced in every server action (`lib/permissions.ts`), not just hidden in the UI.
- **Tasks** — statuses Backlog→Completed/Cancelled, priorities, tags, comments, due dates (IST), optimistic status changes, filters + grouped list, reminders with channel picker (in-app / email / SMS / WhatsApp) fired by the cron route.
- **Clients** — workspace per client: projects, open tasks by partner, invoices & payments, meetings, activity, notes, status control.
- **Projects** — timeline rail (start → deadline, today tick, task markers), progress slider, per-project task creation.
- **Meetings & MOM** — schedule with participants, write minutes (discussion / decisions / action items), **convert any action item into a task in one click** — the task links back to the meeting.
- **Finance** — invoices (statuses derived from payments + due date), partial payments, payment register, **payment reminders with per-channel delivery records**, expense log across 8 categories with month/category/partner filters.
- **Revenue** — 12-month revenue vs expenses chart (pure SVG), monthly stats, revenue by client with share.
- **Overview & My Day** — company pulse (cash, overdue, workload, schedule, activity) and a personal daily view with private notes.
- **Search** — ⌘K palette + global search across clients, projects, tasks, meetings; quick actions with `?new=1` deep links.
- **Notifications** — in-app center with unread badge; external deliveries logged to `NotificationDelivery`.
- **Audit & activity** — human-readable activity feed everywhere; sensitive changes also land in `AuditLog`.

See `docs/ROADMAP.md` for what was deliberately deferred (reports module, attachments upload, notification preferences, dark mode…).

## Scripts

```bash
npm run dev          # develop
npm run build        # prisma generate + next build
npm run db:migrate   # prisma migrate dev
npm run db:deploy    # prisma migrate deploy (CI/prod)
npm run db:seed      # seed partners + demo data
npm run db:studio    # inspect the DB
npm test             # vitest (pure-unit: format/finance/permissions/validation)
```

## Security notes

- All mutations are **server actions** that re-check the session and role; the browser is never trusted.
- Zod validates every input; Prisma parameterises every query.
- Rate limits: login (5/5 min/identifier) and payment reminders (20/hr/user) — in-memory, per instance (see `docs/ARCHITECTURE.md` for the serverless caveat).
- Security headers set in `next.config.ts`; the app is `noindex` and meant to live behind a private URL.
- **A private GitHub repo does not make the deployed URL private** — protect the Vercel deployment or rely on the login wall + strong passwords. Details in `docs/DEPLOYMENT.md`.

## Docs

- `docs/ARCHITECTURE.md` — decisions, data model, module map, conventions
- `docs/DEPLOYMENT.md` — Neon + Vercel step-by-step, cron, provider setup
- `docs/ROADMAP.md` — deferred features and suggested next phases
