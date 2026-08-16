# Architecture & Decisions

This is the "why" behind YAKOOHA OS. The brief said *make decisions and document them* — here they are.

## Shape of the app

```
app/
  login/                    public
  (app)/                    authenticated shell (sidebar 01–11, topbar, ⌘K, footer)
    overview  my-day  tasks[/id]  clients[/id]  projects[/id]
    meetings[/id]  finance  expenses  revenue  notifications  settings
  api/auth/[...nextauth]    Auth.js handlers
  api/health                liveness
  api/cron/reminders        hourly job (task reminders + overdue invoices)
components/                 ui kit, shell, feature components
lib/                        db, auth, permissions, validation, format, finance,
                            notifications/ (providers + dispatch), actions/ (all mutations)
prisma/                     schema + seed
```

**Server Components read, Server Actions write.** There is no ad-hoc REST layer: every page
is an RSC doing typed Prisma reads; every mutation is a `"use server"` action returning a
uniform `ActionState { ok, error?, message? }`. The only routes are auth, health, and cron.
Fewer moving parts, end-to-end types, and the session/role check lives in one place per action.

## Key decisions

1. **Auth.js v5 (credentials) with JWT sessions.** Three fixed partner accounts; no sign-up.
   Config is split into `lib/auth.config.ts` (edge-safe, used by `middleware.ts`) and
   `lib/auth.ts` (Node: Prisma + bcrypt). JWT keeps middleware DB-free; role/name are
   embedded in the token and re-read from DB inside sensitive actions.

2. **RBAC as data, enforced server-side.** `lib/permissions.ts` is a tiny `can.*` table.
   UI may hide buttons, but every action re-checks (`viewFinance`, `deleteClient`,
   `deleteTask(creator|CEO)`, …). `ADMIN`/`EMPLOYEE` enum values exist for future hires
   without a migration.

3. **Derived invoice status.** The DB stores intent (`DRAFT/SENT/PARTIALLY_PAID/PAID/OVERDUE/CANCELLED`),
   but the UI always renders `effectiveStatus(invoice, now)` computed from payments + due date,
   so an unpaid `SENT` invoice shows **Overdue** the moment its date passes — no job needed for
   display. The hourly cron additionally *persists* the flip to `OVERDUE` and notifies the
   client owner, so filters and history match reality.

4. **Money is `Decimal(12,2)` in Postgres, `Number` at the edge.** Prisma `Decimal` never
   crosses into client components (serialized via `Number()`); paise are accepted but the
   UI displays rounded INR (`Intl en-IN`). Payments are guarded in a transaction:
   `sum(payments) ≤ amount + 0.01`.

5. **IST everywhere.** All `<input type=date/time>` values are parsed as `+05:30`
   (`parseISTDateTime`), and all rendering uses `Intl` with `Asia/Kolkata` — correct on any
   server region, DST-free. "Today" boundaries come from `startOfTodayIST`.

6. **Notifications: one dispatcher, swappable providers.** `lib/notifications/providers.ts`
   implements `console` (default, logs the full message), `resend`, `twilio` (SMS+WA), and
   `meta` (WhatsApp Cloud API). `dispatch()` writes a `NotificationDelivery` row per channel
   with SENT/FAILED/SKIPPED + error text, so "did the reminder go out?" is answerable in-app.
   Missing phone/email → recorded as SKIPPED rather than silently dropped.
   *Meta note:* free-form WhatsApp texts deliver only inside a 24-h customer session;
   production nudges should use an approved template (documented in DEPLOYMENT).

7. **MOM → Task is a first-class link.** `MeetingActionItem.taskId` is unique+nullable; conversion
   creates the task (tagged `meeting`), links it, notifies the assignee, and the task page shows
   "From minutes of …". Idempotent by construction.

8. **Search is DB-side `contains/insensitive`** across four entities, debounced from the ⌘K
   palette via a server action. At three-partner scale this beats maintaining a search index;
   swap for `pg_trgm`/FTS later if data grows.

9. **Cache strategy: correctness first.** After any mutation, `revalidateApp()` calls
   `revalidatePath("/", "layout")` — the whole tree re-renders on next navigation. With three
   users the cost is trivial and it eliminates a whole class of stale-data bugs. Optimistic
   UI (status selects) keeps interactions instant; failures revert + toast.

10. **Rate limiting is in-memory** (login 5/5min, reminders 20/hr). Honest caveat: on
    serverless this is per-instance, i.e. best-effort. Fine for 3 users; move to Upstash/
    Postgres counters if it ever matters (ROADMAP).

11. **Personal notes instead of "personal workspace" tables.** `PersonalNote` (user-scoped,
    pinnable) covers the daily-driver need on My Day without inventing a second task system.

12. **Tags are `String[]` on Task.** A join table adds nothing at this scale; Postgres arrays
    filter fine and keep the form a single input.

13. **Hand-rolled UI kit, no component library.** ~10 primitives (Button/Input/Select/Badge/
    Dialog/Toast/Stat/SectionHeader/EmptyState/Avatar) in two files. The YAKOOHA look —
    mono uppercase eyebrows, numbered sections `01 —`, hairlines, 3px radius, paper/ink
    palette, one ultramarine accent — is easier to hold consistent without fighting a library.
    Fonts: Archivo + IBM Plex Mono via `next/font`.

14. **Errors are values.** Actions never throw for expected failures (validation, permission,
    over-payment, duplicate invoice number → friendly P2002 message); they return
    `{ ok:false, error }` rendered inline or as a toast. Unexpected errors hit `error.tsx`.

## Data model notes

- `User` ←owns→ `Client` ←→ `Project` ←→ `Task` (+`TaskComment`, `TaskReminder`)
- `Meeting` ←→ `MeetingParticipant`; `MeetingMinute` (1:1) ←→ `MeetingActionItem` (→ `Task?`)
- `Invoice` ←→ `Payment`; `Expense` standalone (optionally client/project-linked)
- `Notification` (in-app) and `NotificationDelivery` (external sends, also invoice-linked)
- `Activity` (human feed, scoped by client/project) vs `AuditLog` (before/after JSON for sensitive changes)
- Deletes: client cascades its tree; task deletion detaches the MOM link (`SetNull`) so minutes stay intact.

## Conventions

- Every list row is a real `<a>` (Next `Link`) — middle-click works everywhere.
- Client components import enum option lists from `lib/constants.ts`, never `@prisma/client`.
- Forms: `useActionState` + hidden ids; dialogs open via local state or `?new=1` (deep-linkable from ⌘K).
- Dates leave the server as ISO strings; money as numbers.
