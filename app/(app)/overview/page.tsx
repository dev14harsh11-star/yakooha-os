import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { QuickCapture } from "@/components/overview/quick-capture";
import {
  inr,
  fmtTime,
  relTime,
  dueLabel,
  startOfTodayIST,
  monthKeyIST,
  istDateStr,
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

/* ── §12.6/§12.15 — large number, small label ────────────────────────── */
function Kpi({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: string;
  sub?: React.ReactNode;
  tone?: "danger";
}) {
  return (
    <div className="glass p-4 sm:p-5">
      <p className="eyebrow">{label}</p>
      <p
        className={cn(
          "tabular mt-1.5 text-2xl font-semibold tracking-tight sm:text-3xl",
          tone === "danger" && "text-danger",
        )}
      >
        {value}
      </p>
      {sub && <p className="mt-1 text-xs text-ink-3">{sub}</p>}
    </div>
  );
}

/* ── §12.10 — Today ring ─────────────────────────────────────────────── */
function Ring({ done, total }: { done: number; total: number }) {
  const r = 34;
  const C = 2 * Math.PI * r;
  const f = total > 0 ? done / total : 0;
  return (
    <div className="relative h-[88px] w-[88px] shrink-0">
      <svg width="88" height="88" viewBox="0 0 88 88" className="-rotate-90">
        <circle cx="44" cy="44" r={r} fill="none" stroke="#E9E8E3" strokeWidth="7" />
        <circle
          cx="44" cy="44" r={r} fill="none" stroke="#2D2AF0" strokeWidth="7"
          strokeLinecap="round" strokeDasharray={`${C * f} ${C}`}
        />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="tabular text-xl font-semibold leading-none">{total}</span>
        <span className="text-[9px] uppercase tracking-wider text-ink-3">tasks</span>
      </span>
    </div>
  );
}

/* ── Insights sparkline: completions per day, accent only ────────────── */
function Sparkline({ points }: { points: number[] }) {
  const W = 320;
  const H = 84;
  const pad = 10;
  const max = Math.max(1, ...points);
  const step = (W - pad * 2) / (points.length - 1);
  const y = (v: number) => H - pad - (v / max) * (H - pad * 2);
  const coords = points.map((v, i) => [pad + i * step, y(v)] as const);
  const line = coords.map(([x, py], i) => `${i === 0 ? "M" : "L"}${x},${py}`).join(" ");
  const area = `${line} L${coords[coords.length - 1]![0]},${H - 2} L${pad},${H - 2} Z`;
  const last = coords[coords.length - 1]!;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Tasks completed per day, last 7 days">
      <path d={area} fill="#2D2AF0" opacity="0.10" />
      <path d={line} fill="none" stroke="#2D2AF0" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {coords.map(([x, py], i) => (
        <circle key={i} cx={x} cy={py} r={i === coords.length - 1 ? 4 : 2.5} fill={i === coords.length - 1 ? "#2D2AF0" : "#FFFFFF"} stroke="#2D2AF0" strokeWidth="2" />
      ))}
      <circle cx={last[0]} cy={last[1]} r="8" fill="#2D2AF0" opacity="0.15" />
    </svg>
  );
}

export default async function OverviewPage() {
  const user = await requireUser();
  const now = new Date();
  const todayStart = startOfTodayIST(now);
  const tomorrowStart = new Date(todayStart.getTime() + DAY);
  const weekEnd = new Date(todayStart.getTime() + 7 * DAY);
  const insightStart = new Date(todayStart.getTime() - 6 * DAY);
  const prevInsightStart = new Date(insightStart.getTime() - 7 * DAY);
  const monthStart = new Date(`${monthKeyIST(now)}-01T00:00:00+05:30`);

  const [
    paidAll, paidMonth, openInvoices, expenseMonth, projectGroups, activeClients,
    meetings, activity, myToday, upNext, weekProjects, weekTasks, doneRecent, donePrevCount,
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
      take: 4,
      include: { client: { select: { name: true } } },
    }),
    prisma.activity.findMany({ orderBy: { createdAt: "desc" }, take: 6 }),
    prisma.task.findMany({
      where: { assigneeId: user.id, dueAt: { gte: todayStart, lt: tomorrowStart } },
      select: { id: true, status: true },
    }),
    prisma.task.findMany({
      where: { assigneeId: user.id, status: { notIn: ["COMPLETED", "CANCELLED"] } },
      include: { client: { select: { name: true } }, project: { select: { name: true } } },
      orderBy: [{ dueAt: { sort: "asc", nulls: "last" } }, { priority: "desc" }],
      take: 5,
    }),
    prisma.project.findMany({
      where: {
        status: { in: ["PLANNING", "ACTIVE", "AT_RISK"] },
        startDate: { not: null, lt: weekEnd },
        deadline: { not: null, gte: todayStart },
      },
      orderBy: { deadline: "asc" },
      take: 4,
      select: { id: true, name: true, startDate: true, deadline: true, status: true },
    }),
    prisma.task.findMany({
      where: { dueAt: { gte: todayStart, lt: weekEnd }, status: { not: "CANCELLED" } },
      select: { id: true, title: true, dueAt: true, status: true },
      take: 40,
    }),
    prisma.task.findMany({
      where: { completedAt: { gte: insightStart } },
      select: { completedAt: true },
    }),
    prisma.task.count({
      where: { completedAt: { gte: prevInsightStart, lt: insightStart } },
    }),
  ]);

  /* Finance */
  const collected = Number(paidAll._sum.amount ?? 0);
  const collectedMonth = Number(paidMonth._sum.amount ?? 0);
  const spentMonth = Number(expenseMonth._sum.amount ?? 0);
  const withDue = openInvoices.map((inv) => ({ inv, due: outstanding(inv) })).filter((x) => x.due > 0);
  const totalOutstanding = withDue.reduce((s, x) => s + x.due, 0);
  const overdueAmount = withDue
    .filter((x) => x.inv.dueDate.getTime() < now.getTime())
    .reduce((s, x) => s + x.due, 0);
  const attention = withDue.slice(0, 6);

  /* Work */
  const pCount = (st: string) => projectGroups.find((g) => g.status === st)?._count._all ?? 0;
  const activeProjects = pCount("ACTIVE") + pCount("PLANNING");
  const atRisk = pCount("AT_RISK") + pCount("ON_HOLD");

  /* Today — mine (§12.10) */
  const todayTotal = myToday.length;
  const todayDone = myToday.filter((t) => t.status === "COMPLETED").length;
  const todayActive = myToday.filter((t) => t.status === "IN_PROGRESS").length;
  const todayPending = todayTotal - todayDone - todayActive;

  /* Focus (§12.19): current in-progress task, else next up */
  const focusTask = upNext.find((t) => t.status === "IN_PROGRESS") ?? upNext[0] ?? null;

  /* Insights: completions per IST day, last 7 days */
  const dayKeys = Array.from({ length: 7 }, (_, i) =>
    istDateStr(new Date(insightStart.getTime() + i * DAY + 6 * 60 * 60 * 1000)),
  );
  const perDay = dayKeys.map(
    (k) => doneRecent.filter((t) => t.completedAt && istDateStr(t.completedAt) === k).length,
  );
  const doneThisWeek = doneRecent.length;
  const delta = doneThisWeek - donePrevCount;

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
    weekday: "long", day: "2-digit", month: "long", timeZone: TZ,
  }).format(now);
  const firstName = user.name.split(" ")[0];

  return (
    <div className="fade-up space-y-5">
      {/* Greeting (§12.4) */}
      <header>
        <p className="eyebrow">{dateLine}</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">
          {greeting(now)}, {firstName}.
        </h1>
        <p className="mt-1.5 text-sm text-ink-3">Here&rsquo;s what needs your attention today.</p>
      </header>

      {/* Row 1 — Focus hero + Today (reference composition) */}
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="relative flex min-h-[190px] flex-col justify-between overflow-hidden rounded-xl bg-ink p-6 text-paper lg:col-span-2">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-accent opacity-25 blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-24 right-24 h-56 w-56 rounded-full bg-danger opacity-20 blur-3xl"
          />
          <div className="relative">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-paper/60">Focus</p>
            {focusTask ? (
              <>
                <h2 className="mt-2 max-w-xl text-xl font-semibold leading-snug md:text-2xl">
                  {focusTask.title}
                </h2>
                <p className="mt-1.5 text-sm text-paper/60">
                  {focusTask.client?.name ?? "Internal"}
                  {focusTask.project && ` · ${focusTask.project.name}`}
                  {focusTask.dueAt && ` · due ${dueLabel(focusTask.dueAt, now).label.toLowerCase()}`}
                </p>
              </>
            ) : (
              <>
                <h2 className="mt-2 text-xl font-semibold md:text-2xl">All clear.</h2>
                <p className="mt-1.5 text-sm text-paper/60">
                  Nothing assigned to you — plan the day.
                </p>
              </>
            )}
          </div>
          <div className="relative mt-5 flex flex-wrap items-center gap-3">
            <Link
              href={focusTask ? `/tasks/${focusTask.id}` : "/tasks?new=1"}
              className="rounded-md bg-danger px-4 py-2 text-sm font-medium text-white transition hover:brightness-110"
            >
              {focusTask ? "Open task" : "Create task"}
            </Link>
            <Link href="/my-day" className="text-sm text-paper/70 transition hover:text-paper">
              View My Day →
            </Link>
          </div>
        </section>

        <section className="glass p-5">
          <div className="flex items-baseline justify-between">
            <p className="eyebrow">Today</p>
            <span className="eyebrow">{dateLine.split(",")[0]}</span>
          </div>
          <div className="mt-3 flex items-center gap-5">
            <Ring done={todayDone} total={todayTotal} />
            <ul className="space-y-1.5 text-sm">
              <li className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-accent" />
                <span className="tabular font-medium">{todayDone}</span>
                <span className="text-ink-3">Completed</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-ink" />
                <span className="tabular font-medium">{todayActive}</span>
                <span className="text-ink-3">In progress</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-line-strong" />
                <span className="tabular font-medium">{todayPending}</span>
                <span className="text-ink-3">Pending</span>
              </li>
            </ul>
          </div>
          <Link href="/my-day" className="mt-3 inline-block text-xs font-medium text-accent">
            View My Day →
          </Link>
        </section>
      </div>

      {/* KPI strip (§12.6) */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="Revenue · Month" value={inr(collectedMonth)} sub={`${inr(collected)} all-time`} />
        <Kpi
          label="Outstanding"
          value={inr(totalOutstanding)}
          tone={totalOutstanding > 0 ? "danger" : undefined}
          sub={
            overdueAmount > 0 ? (
              <span className="font-medium text-danger">{inr(overdueAmount)} overdue</span>
            ) : ("Nothing overdue")
          }
        />
        <Kpi
          label="Active projects"
          value={String(activeProjects)}
          sub={
            atRisk > 0 ? (
              <span className="font-medium text-danger">{atRisk} need attention</span>
            ) : ("All on track")
          }
        />
        <Kpi label="Active clients" value={String(activeClients)} sub={`${inr(spentMonth)} spent this month`} />
      </div>

      {/* Row 2 — Up Next | Timeline (reference composition) */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="glass p-5">
          <div className="flex items-baseline justify-between">
            <p className="eyebrow">Up next</p>
            <Link href="/tasks" className="text-xs font-medium text-accent">See all →</Link>
          </div>
          {upNext.length === 0 ? (
            <p className="mt-3 text-sm text-ink-3">Nothing queued — your open tasks will line up here.</p>
          ) : (
            <ul className="mt-1.5">
              {upNext.map((t) => {
                const overdue = t.dueAt ? t.dueAt < now : false;
                const isToday = t.dueAt && t.dueAt >= todayStart && t.dueAt < tomorrowStart;
                const d = t.dueAt ? dueLabel(t.dueAt, now) : null;
                return (
                  <li key={t.id}>
                    <Link
                      href={`/tasks/${t.id}`}
                      className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 transition hover:bg-black/[0.03]"
                    >
                      <span
                        aria-hidden
                        className={cn(
                          "h-3.5 w-3.5 shrink-0 rounded-full border-2",
                          t.status === "IN_PROGRESS"
                            ? "border-accent bg-accent"
                            : overdue ? "border-danger" : "border-ink-3",
                        )}
                      />
                      <span className="min-w-0 flex-1 truncate text-sm font-medium">{t.title}</span>
                      <span className="hidden max-w-[9rem] truncate rounded-full bg-accent-soft px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-accent sm:inline">
                        {t.client?.name ?? "Internal"}
                      </span>
                      {t.dueAt && (
                        <span className={cn("tabular shrink-0 text-xs", overdue ? "font-medium text-danger" : "text-ink-3")}>
                          {isToday ? fmtTime(t.dueAt) : d?.label}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="glass p-5">
          <div className="flex items-baseline justify-between">
            <p className="eyebrow">Timeline</p>
            <span className="eyebrow">This week</span>
          </div>
          {weekProjects.length === 0 && weekTasks.length === 0 ? (
            <p className="mt-3 text-sm text-ink-3">Deadlines and due tasks will chart here.</p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <div className="min-w-[480px]">
                <div className="grid grid-cols-7 gap-1">
                  {dayLabels.map((d, i) => (
                    <span
                      key={d}
                      className={cn(
                        "rounded-full py-1 text-center font-mono text-[10px] uppercase tracking-wider",
                        i === 0 ? "bg-accent font-semibold text-white" : "text-ink-3",
                      )}
                    >
                      {d}
                    </span>
                  ))}
                </div>
                <div className="relative mt-2.5 space-y-2">
                  <div className="pointer-events-none absolute inset-y-0 left-0 right-0">
                    {[1, 2, 3, 4, 5, 6].map((i) => (
                      <span key={i} className="absolute inset-y-0 w-px bg-black/[0.06]" style={{ left: `${(i / 7) * 100}%` }} />
                    ))}
                  </div>
                  {weekProjects.map((p) => {
                    const left = pct(p.startDate as Date);
                    const width = Math.max(pct(p.deadline as Date) - left, 4);
                    return (
                      <div key={p.id} className="relative h-7">
                        <Link
                          href={`/projects/${p.id}`}
                          title={p.name}
                          className={cn(
                            "absolute inset-y-0 flex items-center overflow-hidden rounded-md border px-2 text-[11px] font-medium",
                            p.status === "AT_RISK"
                              ? "border-danger/50 bg-danger-soft text-danger"
                              : "border-accent/40 bg-accent-soft text-accent",
                          )}
                          style={{ left: `${left}%`, width: `${width}%` }}
                        >
                          <span className="truncate">{p.name}</span>
                        </Link>
                        <span
                          title={`Deadline · ${p.name}`}
                          className="absolute top-1/2 z-10 h-2 w-2 -translate-y-1/2 rotate-45 bg-danger"
                          style={{ left: `calc(${pct(p.deadline as Date)}% - 4px)` }}
                        />
                      </div>
                    );
                  })}
                  {weekTasks.length > 0 && (
                    <div className="relative h-6">
                      {weekTasks.map((t) => (
                        <span
                          key={t.id}
                          title={t.title}
                          className={cn(
                            "absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full",
                            t.status === "COMPLETED" ? "bg-accent" : (t.dueAt as Date) < now ? "bg-danger" : "bg-ink",
                          )}
                          style={{ left: `${pct(t.dueAt as Date)}%` }}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Row 3 — Insights | Quick Capture (reference composition) */}
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="glass p-5 lg:col-span-2">
          <p className="eyebrow">Insights</p>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
            <div>
              <p className="text-sm text-ink-2">Tasks completed this week</p>
              <p className="tabular mt-1 text-3xl font-semibold tracking-tight">
                {doneThisWeek}
                <span
                  className={cn(
                    "ml-2 align-middle text-sm font-medium",
                    delta > 0 ? "text-accent" : delta < 0 ? "text-danger" : "text-ink-3",
                  )}
                >
                  {delta > 0 ? `↑ ${delta}` : delta < 0 ? `↓ ${Math.abs(delta)}` : "—"} vs last week
                </span>
              </p>
            </div>
            <div className="w-full max-w-sm flex-1 basis-56">
              <Sparkline points={perDay} />
            </div>
          </div>
        </section>

        <section className="glass p-5">
          <p className="eyebrow">Quick capture</p>
          <p className="mt-1.5 text-sm text-ink-2">What do you want to do?</p>
          <QuickCapture />
        </section>
      </div>

      {/* Row 4 — Payments | Meetings + Activity (§12.13) */}
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="glass p-5 lg:col-span-2">
          <div className="flex items-baseline justify-between">
            <p className="eyebrow">Payments to chase</p>
            <Link href="/finance" className="text-xs font-medium text-accent">Open finance →</Link>
          </div>
          {attention.length === 0 ? (
            <p className="mt-3 text-sm text-ink-3">Nothing outstanding — every invoice is settled.</p>
          ) : (
            <div className="mt-1">
              {attention.map(({ inv, due }) => {
                const d = dueLabel(inv.dueDate, now);
                return (
                  <Link
                    key={inv.id}
                    href={`/clients/${inv.client.id}`}
                    className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 transition hover:bg-black/[0.03]"
                  >
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{inv.client.name}</span>
                    <span className="hidden font-mono text-[11px] text-ink-3 sm:inline">{inv.number}</span>
                    <span className={cn("text-xs", d.tone === "danger" ? "font-medium text-danger" : "text-ink-3")}>
                      {d.label}
                    </span>
                    <span className="tabular w-24 text-right text-sm font-semibold">{inr(due)}</span>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <div className="space-y-4">
          <section className="glass p-5">
            <p className="eyebrow">Today &amp; upcoming</p>
            {meetings.length === 0 ? (
              <p className="mt-2 text-sm text-ink-3">No meetings scheduled.</p>
            ) : (
              <ul className="mt-1">
                {meetings.map((m) => (
                  <li key={m.id}>
                    <Link
                      href={`/meetings/${m.id}`}
                      className="-mx-2 flex items-baseline gap-3 rounded-lg px-2 py-2 transition hover:bg-black/[0.03]"
                    >
                      <span className="tabular font-mono text-[11px] text-accent">{fmtTime(m.startsAt)}</span>
                      <span className="min-w-0 flex-1 truncate text-sm">{m.title}</span>
                    </Link>
                  </li>
                ))}
              </ul>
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
    </div>
  );
}
