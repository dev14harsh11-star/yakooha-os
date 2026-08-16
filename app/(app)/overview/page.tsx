import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { Stat, SectionHeader, EmptyState } from "@/components/ui/feedback";
import { Badge } from "@/components/ui/primitives";
import { inr, fmtTime, relTime, dueLabel, startOfTodayIST, monthKeyIST } from "@/lib/format";
import { outstanding } from "@/lib/finance";

export const metadata: Metadata = { title: "Overview" };

export default async function OverviewPage() {
  await requireUser();
  const now = new Date();
  const todayStart = startOfTodayIST(now);
  const weekEnd = new Date(todayStart.getTime() + 7 * 24 * 60 * 60 * 1000);
  const monthStart = new Date(`${monthKeyIST(now)}-01T00:00:00+05:30`);

  const [
    paidAll,
    paidMonth,
    openInvoices,
    expenseAll,
    expenseMonth,
    projectGroups,
    openTasks,
    overdueTasks,
    dueTodayTasks,
    activeClients,
    meetings,
    activity,
  ] = await Promise.all([
    prisma.payment.aggregate({ _sum: { amount: true } }),
    prisma.payment.aggregate({ _sum: { amount: true }, where: { paidAt: { gte: monthStart } } }),
    prisma.invoice.findMany({
      where: { status: { in: ["SENT", "PARTIALLY_PAID", "OVERDUE"] } },
      include: { payments: true, client: { select: { id: true, name: true } } },
      orderBy: { dueDate: "asc" },
    }),
    prisma.expense.aggregate({ _sum: { amount: true } }),
    prisma.expense.aggregate({ _sum: { amount: true }, where: { date: { gte: monthStart } } }),
    prisma.project.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.task.count({ where: { status: { notIn: ["COMPLETED", "CANCELLED"] } } }),
    prisma.task.count({
      where: { status: { notIn: ["COMPLETED", "CANCELLED"] }, dueAt: { lt: now } },
    }),
    prisma.task.count({
      where: {
        status: { notIn: ["COMPLETED", "CANCELLED"] },
        dueAt: { gte: todayStart, lt: new Date(todayStart.getTime() + 24 * 60 * 60 * 1000) },
      },
    }),
    prisma.client.count({ where: { status: "ACTIVE" } }),
    prisma.meeting.findMany({
      where: { startsAt: { gte: todayStart } },
      orderBy: { startsAt: "asc" },
      take: 6,
      include: { client: { select: { name: true } } },
    }),
    prisma.activity.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { actor: { select: { name: true } } },
    }),
  ]);

  const collected = Number(paidAll._sum.amount ?? 0);
  const collectedMonth = Number(paidMonth._sum.amount ?? 0);
  const spent = Number(expenseAll._sum.amount ?? 0);
  const spentMonth = Number(expenseMonth._sum.amount ?? 0);
  const net = collected - spent;

  const withDue = openInvoices
    .map((inv) => ({ inv, due: outstanding(inv) }))
    .filter((x) => x.due > 0);
  const totalOutstanding = withDue.reduce((s, x) => s + x.due, 0);
  const overdueAmount = withDue
    .filter((x) => x.inv.dueDate.getTime() < now.getTime())
    .reduce((s, x) => s + x.due, 0);
  const dueThisWeek = withDue
    .filter((x) => x.inv.dueDate >= todayStart && x.inv.dueDate < weekEnd)
    .reduce((s, x) => s + x.due, 0);
  const attention = withDue.slice(0, 6);

  const pCount = (s: string) => projectGroups.find((g) => g.status === s)?._count._all ?? 0;
  const activeProjects = pCount("ACTIVE") + pCount("PLANNING");
  const atRisk = pCount("AT_RISK") + pCount("ON_HOLD");

  return (
    <div className="space-y-10 fade-up">
      {/* 01 — Finance */}
      <section className="space-y-5">
        <SectionHeader
          index="01"
          title="Finance"
          action={
            <Link href="/finance" className="eyebrow hover:text-ink">
              Open finance →
            </Link>
          }
        />
        <div className="grid grid-cols-2 gap-x-6 gap-y-7 md:grid-cols-4">
          <Stat label="Collected · All time" value={inr(collected)} />
          <Stat label="Collected · This month" value={inr(collectedMonth)} />
          <Stat label="Outstanding" value={inr(totalOutstanding)} tone={totalOutstanding > 0 ? "warn" : undefined} />
          <Stat label="Overdue" value={inr(overdueAmount)} tone={overdueAmount > 0 ? "danger" : "ok"} />
          <Stat label="Expenses · All time" value={inr(spent)} />
          <Stat label="Expenses · This month" value={inr(spentMonth)} />
          <Stat label="Net position" value={inr(net)} tone={net >= 0 ? "ok" : "danger"} />
          <Stat label="Due this week" value={inr(dueThisWeek)} />
        </div>
      </section>

      {/* 02 — Work */}
      <section className="space-y-5">
        <SectionHeader index="02" title="Work" />
        <div className="grid grid-cols-2 gap-x-6 gap-y-7 md:grid-cols-4">
          <Stat label="Active projects" value={String(activeProjects)} sub={atRisk > 0 ? `${atRisk} need attention` : "All on track"} tone={atRisk > 0 ? "warn" : undefined} />
          <Stat label="Open tasks" value={String(openTasks)} sub={`${dueTodayTasks} due today`} />
          <Stat label="Overdue tasks" value={String(overdueTasks)} tone={overdueTasks > 0 ? "danger" : "ok"} />
          <Stat label="Active clients" value={String(activeClients)} />
        </div>
      </section>

      <div className="grid gap-10 lg:grid-cols-5">
        {/* 03 — Payments requiring attention */}
        <section className="space-y-4 lg:col-span-3">
          <SectionHeader index="03" title="Payments to chase" />
          {attention.length === 0 ? (
            <EmptyState title="Nothing outstanding" hint="Every invoice is settled." />
          ) : (
            <div>
              {attention.map(({ inv, due }) => {
                const d = dueLabel(inv.dueDate, now);
                return (
                  <Link
                    key={inv.id}
                    href={`/clients/${inv.client.id}`}
                    className="flex items-center gap-3 border-b hairline py-3 transition hover:bg-surface"
                  >
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">
                      {inv.client.name}
                    </span>
                    <span className="hidden font-mono text-xs text-ink-3 sm:inline">
                      {inv.number}
                    </span>
                    <Badge tone={d.tone}>{d.label}</Badge>
                    <span className="tabular w-28 text-right text-sm font-semibold">
                      {inr(due)}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <div className="space-y-10 lg:col-span-2">
          {/* 04 — Schedule */}
          <section className="space-y-4">
            <SectionHeader index="04" title="Today & upcoming" />
            {meetings.length === 0 ? (
              <EmptyState title="No meetings scheduled" />
            ) : (
              <ul>
                {meetings.map((m) => (
                  <li key={m.id}>
                    <Link
                      href={`/meetings/${m.id}`}
                      className="flex items-baseline gap-3 border-b hairline py-2.5 transition hover:bg-surface"
                    >
                      <span className="tabular font-mono text-xs text-ink-3">
                        {fmtTime(m.startsAt)}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-sm">{m.title}</span>
                      {m.client && (
                        <span className="hidden truncate text-xs text-ink-3 sm:inline">
                          {m.client.name}
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* 05 — Activity */}
          <section className="space-y-4">
            <SectionHeader index="05" title="Activity" />
            {activity.length === 0 ? (
              <EmptyState title="No activity yet" hint="Actions across the team will show up here." />
            ) : (
              <ul className="space-y-3">
                {activity.map((a) => (
                  <li key={a.id} className="flex gap-3 text-sm">
                    <span className="eyebrow mt-0.5 w-16 shrink-0">{relTime(a.createdAt, now)}</span>
                    <span className="text-ink-2">{a.summary}</span>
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
