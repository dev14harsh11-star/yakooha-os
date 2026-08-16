# Roadmap — deliberately deferred

v1 optimises for the three partners' daily loop. These were cut on purpose, in rough order
of expected value:

## Phase 2 — quality of life
- **Notification preferences** per user (which events, which channels, quiet hours).
- **Meeting edit/reschedule + cancel** (create/minute/convert exist today).
- **Task board view** (kanban drag between the existing statuses) alongside the list.
- **Client/project archive & delete flows** with confirm + audit (status changes exist).
- **Attachment uploads** — schema (`Attachment`) is already in place; add UploadThing/S3 and
  wire to tasks + clients.

## Phase 3 — money
- **Invoice PDF generation** (react-pdf) + email the invoice itself, not just reminders.
- **GST fields** (GSTIN, tax %, HSN) and a filing-friendly export (CSV per quarter).
- **Recurring invoices** for retainers (Aarna/Kaveri pattern) via the cron route.
- **Reports module**: monthly P&L, receivables ageing buckets, partner workload — printable.

## Phase 4 — scale & polish
- Durable **rate limiting** (Upstash/Postgres) once instances multiply.
- **Postgres FTS/pg_trgm** search when `contains` stops feeling instant.
- **Dark mode** (tokens are already CSS-variable-friendly).
- **WhatsApp template messages** for cold reminders (24-h session limit noted in DEPLOYMENT).
- **Employee onboarding**: EMPLOYEE/ADMIN roles are modelled; add invite flow + per-client
  visibility scoping before the first hire.
- **Mobile PWA** wrapper (icons/manifest) for home-screen install.

## Small known limitations (v1)
- Task title/description aren't editable post-create (assignee/priority/due are) — trivial to add.
- Reminder list shows scheduled/sent but has no delete.
- In-memory rate limits reset per serverless instance.
- Global search matches names/titles only (not comment bodies or notes).
