import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { EmptyState } from "@/components/ui/feedback";
import {
  inr,
  fmtTime,
  relTime,
  dueLabel,
  startOfTodayIST,
  monthKeyIST,
  TZ,
} from "@/lib/format";
import { outstanding } from "@/lib/finance";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Overview" };

const DAY = 24 * 60 * 60 * 1000;

function greeting(now: Date) {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: TZ }).format(now),
  );
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

/* ── §12.6 / §12.15 — minimal KPI widget: large number, small label ──── */
function Kpi({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: string;
  sub?: React.ReactNode;
  tone?: "danger" | "accent";
}) {
  return (
    <div className="glass p-5">
      <p className="eyebrow">{label}</p>
      <p
        className={cn(
          "tabular mt-2 text-3xl font-semibold tracking-tight",
          tone === "danger" && "text-danger",
          tone === "accent" && "text-accent",
        )}
      >
        {value}
      </p>
      {sub && <p className="mt-1 text-xs text-ink-3">{sub}</p>}
    </div>
  );
}

/* ── §12.10 — Today ring, four-color only ────────────────────────────── */
function Ring({ done, total }: { done: number; total: number }) {
  const r = 30;
  const C = 2 * Math.PI * r;
  const f = total > 0 ? done / total : 0;
  return (
    <div className="relative h-[76px] w-[76px] shrink-0">
      <svg width="76" height="76" viewBox="0 0 76 76" className="-rotate-90">
        <circle cx="38" cy="38" r={r} fill="none" stroke="#E9E8E3" strokeWidth="6" />
        <circle
          cx="38"
          cy="38"
          r={r}
          fill="none"
          stroke="#2D2AF0"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={`${C * f} ${C}`}
        />
      </svg>
      <span className="tabular absolute inset-0 flex items-center justify-center text-xl font-semibold">
        {total}
      </span>
    </div>
  );
}

export default async function OverviewPage() {
  const user = await requireUser();
  const now = new Date();
  const todayStart = startOfTodayIST(now);
  const tomorrowStart = new Date(todayStart.getTime() + DAY);
  const weekEnd = new Date(todayStart.getTime() + 7 * DAY);
  const monthStart = new Date(`${monthKeyIST(now)}-01T00:00:00+05:30`);

  const [
    paidAll,
    paidMonth,
    openInvoices,
    expenseMonth,
    projectGroups,
    activeClients,
    meetings,
    activity,
    myToday,
    upNext,
    weekProjects,
    weekTasks,
  ] = await Promise.all([
    prisma.payment.aggregate({ _sum: { amount: true } }),
    prisma.payment.aggregate({ _sum: { amount: true }, where: { paidAt: { gte: monthStart } } }),
    prisma.invoice.findMany({
      where: { status: { in: ["SENT", "PARTIALLY_PAID", "OVERDUE"] } },
      include: { payments: true, client: { select: { id: true, name: true } } },
      orderBy: { dueDate: "asc" },
    }),
    prisma.expense.aggregate({ _sum: { amount: true }, where: { date: { gte: monthStart } } }),
    prisma.project.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.client.count({ where: { status: "ACTIVE" } }),
    prisma.meeting.findMany({
      where: { startsAt: { gte: todayStart } },
      orderBy: { startsAt: "asc" },
      take: 5,
      include: { client: { select: { name: true } } },
    }),
    prisma.activity.findMany({ orderBy: { createdAt: "desc" }, take: 7 }),
    prisma.task.findMany({
      where: { assigneeId: user.id, dueAt: { gte: todayStart, lt: tomorrowStart } },
      select: { id: true, status: true },
    }),
    prisma.task.findMany({
      where: { assigneeId: user.id, status: { notIn: ["COMPLETED", "CANCELLED"] } },
      include: { client: { select: { name: true } }, project: { select: { name: true } } },
      orderBy: [{ dueAt: { sort: "asc", nulls: "last" } }, { priority: "desc" }],
      take: 6,
    }),
    prisma.project.findMany({
      where: {
        status: { in: ["PLANNING", "ACTIVE", "AT_RISK"] },
        startDate: { not: null, lt: weekEnd },
        deadline: { not: null, gte: todayStart },
      },
      orderBy: { deadline: "asc" },
      take: 5,
      select: { id: true, name: true, startDate: true, deadline: true, status: true },
    }),
    prisma.task.findMany({
      where: { dueAt: { gte: todayStart, lt: weekEnd }, status: { not: "CANCELLED" } },
      select: { id: true, title: true, dueAt: true, status: true },
      take: 40,
    }),
  ]);

  /* Finance */
  const collected = Number(paidAll._sum.amount ?? 0);
  const collectedMonth = Number(paidMonth._sum.amount ?? 0);
  const spentMonth = Number(expenseMonth._sum.amount ?? 0);
  const withDue = openInvoices
    .map((inv) => ({ inv, due: outstanding(inv) }))
    .filter((x) => x.due > 0);
  const totalOutstanding = withDue.reduce((s, x) => s + x.due, 0);
  const overdueAmount = withDue
    .filter((x) => x.inv.dueDate.getTime() < now.getTime())
    .reduce((s, x) => s + x.due, 0);
  const attention = withDue.slice(0, 6);

  /* Work */
  const pCount = (st: string) => projectGroups.find((g) => g.status === st)?._count._all ?? 0;
  const activeProjects = pCount("ACTIVE") + pCount("PLANNING");
  const atRisk = pCount("AT_RISK") + pCount("ON_HOLD");

  /* Today (§12.10) — mine */
  const todayTotal = myToday.length;
  const todayDone = myToday.filter((t) => t.status === "COMPLETED").length;
  const todayActive = myToday.filter((t) => t.status === "IN_PROGRESS").length;
  const todayPending = todayTotal - todayDone - todayActive;

  /* Timeline (§12.11) */
  const weekSpan = 7 * DAY;
  const pct = (d: Date) =>
    Math.min(100, Math.max(0, ((d.getTime() - todayStart.getTime()) / weekSpan) * 100));
  const dayLabels = Array.from({ length: 7 }, (_, i) =>
    new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "2-digit", timeZone: TZ }).format(
      new Date(todayStart.getTime() + i * DAY + 6 * 60 * 60 * 1000),
    ),
  );

  const dateLine = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    timeZone: TZ,
  }).format(now);
  const firstName = user.name.split(" ")[0];

  return (
    <div className="fade-up space-y-6">
      {/* §12.4 — greeting header */}
      <header>
        <p className="eyebrow">{dateLine}</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">
          {greeting(now)}, {firstName}.
        </h1>
        <p className="mt-1.5 text-sm text-ink-3">Here&rsquo;s what needs your attention today.</p>
      </header>

      {/* Row A — primary widgets (§12.8 Level 01) */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div className="glass flex items-center gap-5 p-5 md:col-span-2">
          <Ring done={todayDone} total={todayTotal} />
          <div className="min-w-0">
            <p className="eyebrow">Today</p>
            <p className="mt-1 text-2xl font-semibold tracking-tight">
              {todayTotal}{" "}
              <span className="text-base font-normal text-ink-3">
                task{todayTotal === 1 ? "" : "s"} due
              </span>
            </p>
            <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-2">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-accent" /> {todayDone} completed
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-ink" /> {todayActive} in progress
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-line-strong" /> {todayPending} pending
              </span>
            </p>
            <Link href="/my-day" className="mt-2 inline-block text-xs font-medium text-accent">
              View My Day →
            </Link>
          </div>
        </div>
        <Kpi
          label="Revenue · This month"
          value={inr(collectedMonth)}
          sub={`${inr(collected)} all-time`}
        />
        <Kpi
          label="Outstanding"
          value={inr(totalOutstanding)}
          tone={totalOutstanding > 0 ? "danger" : undefined}
          sub={
            overdueAmount > 0 ? (
              <span className="font-medium text-danger">{inr(overdueAmount)} overdue</span>
            ) : (
              "Nothing overdue"
            )
          }
        />
      </div>

      {/* Row B — secondary KPIs (§12.8 Level 02) */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi
          label="Active projects"
          value={String(activeProjects)}
          sub={
            atRisk > 0 ? (
              <span className="font-medium text-danger">{atRisk} need attention</span>
            ) : (
              "All on track"
            )
          }
        />
        <Kpi label="Active clients" value={String(activeClients)} />
        <Kpi
          label="Meetings"
          value={String(meetings.length)}
          sub={meetings[0] ? `Next · ${fmtTime(meetings[0].startsAt)}` : "None scheduled"}
        />
        <Kpi label="Expenses · Month" value={inr(spentMonth)} />
      </div>

      {/* Row C — Up Next + Quick Action / schedule (§12.9, §12.12) */}
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="glass p-5 lg:col-span-2">
          <div className="flex items-baseline justify-between">
            <p className="eyebrow">Up next</p>
            <Link href="/tasks" className="text-xs font-medium text-accent">
              See all →
            </Link>
          </div>
          {upNext.length === 0 ? (
            <div className="pt-3">
              <EmptyState title="Nothing queued" hint="Your open tasks will line up here." />
            </div>
          ) : (
            <ul className="mt-2">
              {upNext.map((t) => {
                const overdue = t.dueAt ? t.dueAt < now : false;
                const d = t.dueAt ? dueLabel(t.dueAt, now) : null;
                const isToday = t.dueAt && t.dueAt >= todayStart && t.dueAt < tomorrowStart;
                return (
                  <li key={t.id}>
                    <Link
                      href={`/tasks/${t.id}`}
                      className="-mx-2 flex items-center gap-3 rounded-md px-2 py-2.5 transition hover:bg-black/[0.03]"
                    >
                      <span
                        aria-hidden
                        className={cn(
                          "h-3.5 w-3.5 shrink-0 rounded-full border-2",
                          t.status === "IN_PROGRESS"
                            ? "border-accent bg-accent"
                            : overdue
                              ? "border-danger"
                              : "border-ink-3",
                        )}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{t.title}</span>
                        <span className="eyebrow">
                          {t.client?.name ?? "Internal"}
                          {t.project && ` · ${t.project.name}`}
                        </span>
                      </span>
                      {t.dueAt && (
                        <span
                          className={cn(
                            "tabular shrink-0 text-xs",
                            overdue ? "font-medium text-danger" : "text-ink-3",
                          )}
                        >
                          {isToday ? `Today · ${fmtTime(t.dueAt)}` : d?.label}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <div className="space-y-4">
          <section className="glass p-5">
            <p className="eyebrow">Quick action</p>
            <p className="mt-1.5 text-sm text-ink-2">What do you want to do?</p>
            <div className="mt-3 space-y-2">
              <Link
                href="/tasks?new=1"
                className="flex items-center justify-center rounded-md bg-danger px-3 py-2 text-sm font-medium text-white transition hover:brightness-110"
              >
                Create task
              </Link>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: "Add client", href: "/clients?new=1" },
                  { label: "Meeting", href: "/meetings?new=1" },
                  { label: "Log expense", href: "/expenses?new=1" },
                  { label: "Payment", href: "/finance" },
                ].map((a) => (
                  <Link
                    key={a.href}
                    href={a.href}
                    className="rounded-md border border-line-strong bg-surface px-3 py-2 text-center text-sm text-ink-2 transition hover:border-ink hover:text-ink"
                  >
                    {a.label}
                  </Link>
                ))}
              </div>
            </div>
          </section>

          <section className="glass p-5">
            <p className="eyebrow">Today &amp; upcoming</p>
            {meetings.length === 0 ? (
              <p className="mt-2 text-sm text-ink-3">No meetings scheduled.</p>
            ) : (
              <ul className="mt-1">
                {meetings.slice(0, 4).map((m) => (
                  <li key={m.id}>
                    <Link
                      href={`/meetings/${m.id}`}
                      className="-mx-2 flex items-baseline gap-3 rounded-md px-2 py-2 transition hover:bg-black/[0.03]"
                    >
                      <span className="tabular font-mono text-[11px] text-accent">
                        {fmtTime(m.startsAt)}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-sm">{m.title}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      {/* Row D — Timeline (§12.11) */}
      <section className="glass p-5">
        <p className="eyebrow">This week</p>
        {weekProjects.length === 0 && weekTasks.length === 0 ? (
          <p className="mt-2 text-sm text-ink-3">
            Nothing dated this week — deadlines and due tasks will chart here.
          </p>
        ) : (
          <div className="mt-3">
            <div className="flex">
              <span className="w-24 shrink-0 sm:w-28" />
              <div className="grid flex-1 grid-cols-7">
                {dayLabels.map((d, i) => (
                  <span
                    key={d}
                    className={cn("eyebrow text-center", i === 0 && "font-semibold text-accent")}
                  >
                    {d}
                  </span>
                ))}
              </div>
            </div>
            <div className="relative mt-2 space-y-1.5">
              <div className="pointer-events-none absolute inset-y-0 left-24 right-0 sm:left-28">
                <span className="absolute inset-y-0 left-0 w-[14.285%] rounded-md bg-accent-soft/60" />
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <span
                    key={i}
                    className="absolute inset-y-0 w-px bg-black/[0.06]"
                    style={{ left: `${(i / 7) * 100}%` }}
                  />
                ))}
              </div>
              {weekProjects.map((p) => {
                const start = p.startDate as Date;
                const end = p.deadline as Date;
                const left = pct(start);
                const width = Math.max(pct(end) - left, 3);
                return (
                  <div key={p.id} className="relative flex items-center">
                    <Link
                      href={`/projects/${p.id}`}
                      className="w-24 shrink-0 truncate pr-2 text-xs text-ink-2 hover:text-ink sm:w-28"
                      title={p.name}
                    >
                      {p.name}
                    </Link>
                    <div className="relative h-6 flex-1">
                      <span
                        title={`${p.name} — deadline in view`}
                        className={cn(
                          "absolute inset-y-1 rounded-md border",
                          p.status === "AT_RISK"
                            ? "border-danger/50 bg-danger-soft"
                            : "border-accent/40 bg-accent-soft",
                        )}
                        style={{ left: `${left}%`, width: `${width}%` }}
                      />
                      <span
                        title={`Deadline · ${p.name}`}
                        className="absolute top-1/2 h-2 w-2 -translate-y-1/2 rotate-45 bg-danger"
                        style={{ left: `${pct(end)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
              {weekTasks.length > 0 && (
                <div className="relative flex items-center">
                  <span className="w-24 shrink-0 pr-2 text-xs text-ink-3 sm:w-28">Tasks</span>
                  <div className="relative h-6 flex-1">
                    {weekTasks.map((t) => (
                      <span
                        key={t.id}
                        title={t.title}
                        className={cn(
                          "absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full",
                          t.status === "COMPLETED"
                            ? "bg-accent"
                            : (t.dueAt as Date) < now
                              ? "bg-danger"
                              : "bg-ink",
                        )}
                        style={{ left: `${pct(t.dueAt as Date)}%` }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Row E — payments + activity (§12.13) */}
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="glass p-5 lg:col-span-2">
          <div className="flex items-baseline justify-between">
            <p className="eyebrow">Payments to chase</p>
            <Link href="/finance" className="text-xs font-medium text-accent">
              Open finance →
            </Link>
          </div>
          {attention.length === 0 ? (
            <p className="mt-2 text-sm text-ink-3">Nothing outstanding — every invoice is settled.</p>
          ) : (
            <div className="mt-1">
              {attention.map(({ inv, due }) => {
                const d = dueLabel(inv.dueDate, now);
                return (
                  <Link
                    key={inv.id}
                    href={`/clients/${inv.client.id}`}
                    className="-mx-2 flex items-center gap-3 rounded-md px-2 py-2.5 transition hover:bg-black/[0.03]"
                  >
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">
                      {inv.client.name}
                    </span>
                    <span className="hidden font-mono text-[11px] text-ink-3 sm:inline">
                      {inv.number}
                    </span>
                    <span
                      className={cn(
                        "text-xs",
                        d.tone === "danger" ? "font-medium text-danger" : "text-ink-3",
                      )}
                    >
                      {d.label}
                    </span>
                    <span className="tabular w-24 text-right text-sm font-semibold">
                      {inr(due)}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <section className="glass p-5">
          <p className="eyebrow">Activity</p>
          {activity.length === 0 ? (
            <p className="mt-2 text-sm text-ink-3">Team actions will show up here.</p>
          ) : (
            <ul className="mt-2 space-y-2.5">
              {activity.map((a) => (
                <li key={a.id} className="flex gap-2.5 text-sm">
                  <span className="eyebrow mt-0.5 w-14 shrink-0">{relTime(a.createdAt, now)}</span>
                  <span className="min-w-0 text-[13px] leading-snug text-ink-2">{a.summary}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
