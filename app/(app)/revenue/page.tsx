import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { Stat, SectionHeader, EmptyState } from "@/components/ui/feedback";
import { RevenueChart } from "@/components/revenue/revenue-chart";
import { inr, monthKeyIST, monthLabel } from "@/lib/format";
import { monthBuckets, sumByMonth } from "@/lib/finance";

export const metadata: Metadata = { title: "Revenue" };

export default async function RevenuePage() {
  await requireUser();
  const now = new Date();
  const keys = monthBuckets(12, now);
  const rangeStart = new Date(`${keys[0]}-01T00:00:00+05:30`);

  const [payments, expenses] = await Promise.all([
    prisma.payment.findMany({
      where: { paidAt: { gte: rangeStart } },
      include: { invoice: { select: { client: { select: { id: true, name: true } } } } },
      orderBy: { paidAt: "asc" },
    }),
    prisma.expense.findMany({
      where: { date: { gte: rangeStart } },
      select: { date: true, amount: true },
    }),
  ]);

  const revenueByMonth = sumByMonth(
    payments.map((p) => ({ at: p.paidAt, amount: Number(p.amount) })),
    keys,
  );
  const expensesByMonth = sumByMonth(
    expenses.map((e) => ({ at: e.date, amount: Number(e.amount) })),
    keys,
  );
  const data = keys.map((key, i) => ({
    key,
    revenue: revenueByMonth[i]!.total,
    expenses: expensesByMonth[i]!.total,
  }));

  const thisKey = monthKeyIST(now);
  const collectedThisMonth = data.find((d) => d.key === thisKey)?.revenue ?? 0;
  const total12 = data.reduce((s, d) => s + d.revenue, 0);
  const avg = Math.round(total12 / 12);
  const best = data.reduce((a, b) => (b.revenue > a.revenue ? b : a), data[0]!);
  const year = thisKey.split("-")[0]!;
  const ytd = data.filter((d) => d.key.startsWith(year)).reduce((s, d) => s + d.revenue, 0);

  // Revenue by client (last 12 months)
  const byClient = new Map<string, { id: string; name: string; total: number }>();
  for (const p of payments) {
    const c = p.invoice.client;
    const cur = byClient.get(c.id) ?? { id: c.id, name: c.name, total: 0 };
    cur.total += Number(p.amount);
    byClient.set(c.id, cur);
  }
  const clientRows = [...byClient.values()].sort((a, b) => b.total - a.total);

  return (
    <div className="space-y-10 fade-up">
      <div className="grid grid-cols-2 gap-x-6 gap-y-7 md:grid-cols-4">
        <Stat label="Collected · This month" value={inr(collectedThisMonth)} />
        <Stat label="Monthly average · 12m" value={inr(avg)} />
        <Stat
          label="Best month"
          value={inr(best.revenue)}
          sub={best.revenue > 0 ? monthLabel(best.key) : undefined}
        />
        <Stat label={`Collected · ${year}`} value={inr(ytd)} />
      </div>

      <section className="space-y-4">
        <SectionHeader index="01" title="Revenue vs expenses · last 12 months" />
        {total12 === 0 && data.every((d) => d.expenses === 0) ? (
          <EmptyState
            title="Nothing to chart yet"
            hint="Record payments and expenses and this fills in."
          />
        ) : (
          <RevenueChart data={data} />
        )}
      </section>

      <section className="space-y-4">
        <SectionHeader index="02" title="Revenue by client · last 12 months" />
        {clientRows.length === 0 ? (
          <EmptyState title="No payments in this window" />
        ) : (
          <div className="max-w-2xl">
            {clientRows.map((c) => {
              const share = total12 > 0 ? (c.total / total12) * 100 : 0;
              return (
                <Link
                  key={c.id}
                  href={`/clients/${c.id}`}
                  className="flex items-center gap-4 border-b hairline py-3 transition hover:bg-surface"
                >
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{c.name}</span>
                  <span className="hidden h-1 w-32 bg-line sm:block">
                    <span className="block h-1 bg-ink" style={{ width: `${share}%` }} />
                  </span>
                  <span className="eyebrow w-10 text-right">{share.toFixed(0)}%</span>
                  <span className="tabular w-28 text-right text-sm font-semibold">
                    {inr(c.total)}
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
