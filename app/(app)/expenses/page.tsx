import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import type { Prisma } from "@prisma/client";
import { Stat, SectionHeader, EmptyState } from "@/components/ui/feedback";
import { Badge, Avatar } from "@/components/ui/primitives";
import { FilterSelect } from "@/components/ui/filters";
import { ExpenseCreateButton } from "@/components/expenses/expense-form";
import { EXPENSE_CATEGORIES, labelFor } from "@/lib/constants";
import { inr, fmtDate, istDateStr, monthKeyIST, monthLabel } from "@/lib/format";
import { monthBuckets } from "@/lib/finance";

export const metadata: Metadata = { title: "Expenses" };

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function ExpensesPage({ searchParams }: { searchParams: SP }) {
  await requireUser();
  const sp = await searchParams;
  const get = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);

  const now = new Date();
  const thisMonth = monthKeyIST(now);
  const month = get("month");

  const where: Prisma.ExpenseWhereInput = {};
  if (get("category")) where.category = get("category") as Prisma.ExpenseWhereInput["category"];
  if (get("partner")) where.paidById = get("partner");
  if (month) {
    const start = new Date(`${month}-01T00:00:00+05:30`);
    const end = new Date(start);
    end.setMonth(end.getMonth() + 1);
    where.date = { gte: start, lt: end };
  }

  const monthStart = new Date(`${thisMonth}-01T00:00:00+05:30`);
  const lastMonthStart = new Date(monthStart);
  lastMonthStart.setMonth(lastMonthStart.getMonth() - 1);

  const [expenses, users, clients, projects, sumAll, sumMonth, sumLast] = await Promise.all([
    prisma.expense.findMany({
      where,
      include: {
        paidBy: { select: { name: true } },
        client: { select: { name: true } },
      },
      orderBy: { date: "desc" },
      take: 150,
    }),
    prisma.user.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.client.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.project.findMany({
      where: { status: { notIn: ["COMPLETED", "ARCHIVED"] } },
      orderBy: { name: "asc" },
      select: { id: true, name: true, clientId: true },
    }),
    prisma.expense.aggregate({ _sum: { amount: true } }),
    prisma.expense.aggregate({ _sum: { amount: true }, where: { date: { gte: monthStart } } }),
    prisma.expense.aggregate({
      _sum: { amount: true },
      where: { date: { gte: lastMonthStart, lt: monthStart } },
    }),
  ]);

  const filteredTotal = expenses.reduce((s, e) => s + Number(e.amount), 0);
  const months = monthBuckets(12, now).reverse();

  return (
    <div className="space-y-10 fade-up">
      <div className="grid grid-cols-2 gap-x-6 gap-y-7 md:grid-cols-4">
        <Stat label="This month" value={inr(Number(sumMonth._sum.amount ?? 0))} />
        <Stat label="Last month" value={inr(Number(sumLast._sum.amount ?? 0))} />
        <Stat label="All time" value={inr(Number(sumAll._sum.amount ?? 0))} />
        <Stat label="Shown below" value={inr(filteredTotal)} sub={`${expenses.length} entries`} />
      </div>

      <section className="space-y-4">
        <SectionHeader
          index="01"
          title="Expense log"
          action={<ExpenseCreateButton clients={clients} projects={projects} today={istDateStr(now)} />}
        />
        <div className="flex flex-wrap gap-2">
          <FilterSelect
            param="month"
            allLabel="All months"
            options={months.map((m) => ({ value: m, label: monthLabel(m) }))}
            className="w-32"
          />
          <FilterSelect param="category" allLabel="All categories" options={EXPENSE_CATEGORIES} className="w-44" />
          <FilterSelect
            param="partner"
            allLabel="All partners"
            options={users.map((u) => ({ value: u.id, label: u.name }))}
            className="w-40"
          />
        </div>

        {expenses.length === 0 ? (
          <EmptyState title="No expenses here" hint="Log the first expense or clear the filters." />
        ) : (
          <div>
            {expenses.map((e) => (
              <div
                key={e.id}
                className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b hairline py-3"
              >
                <span className="tabular w-24 shrink-0 font-mono text-xs text-ink-3">
                  {fmtDate(e.date)}
                </span>
                <span className="min-w-0 flex-1 basis-48">
                  <span className="block truncate text-sm">{e.description}</span>
                  {e.client && <span className="eyebrow">{e.client.name}</span>}
                </span>
                <Badge>{labelFor(EXPENSE_CATEGORIES, e.category)}</Badge>
                <Avatar name={e.paidBy.name} className="h-6 w-6 text-[9px]" />
                <span className="tabular w-24 text-right text-sm font-semibold">
                  {inr(Number(e.amount))}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
