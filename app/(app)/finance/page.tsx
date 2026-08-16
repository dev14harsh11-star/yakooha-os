import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import type { Prisma } from "@prisma/client";
import { Stat, SectionHeader, EmptyState } from "@/components/ui/feedback";
import { Badge, Avatar } from "@/components/ui/primitives";
import { FilterSelect } from "@/components/ui/filters";
import {
  NewInvoiceButton,
  RecordPaymentButton,
  SendReminderButton,
  InvoiceStatusButtons,
} from "@/components/finance/finance-dialogs";
import { INVOICE_STATUSES, labelFor, toneFor } from "@/lib/constants";
import { inr, fmtDate, fmtDateTime, istDateStr, startOfTodayIST, monthKeyIST } from "@/lib/format";
import { outstanding, paidSum, effectiveStatus, suggestNextInvoiceNumber } from "@/lib/finance";

export const metadata: Metadata = { title: "Finance" };

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function FinancePage({ searchParams }: { searchParams: SP }) {
  await requireUser();
  const sp = await searchParams;
  const get = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);

  const now = new Date();
  const todayStart = startOfTodayIST(now);
  const weekEnd = new Date(todayStart.getTime() + 7 * 24 * 60 * 60 * 1000);
  const monthStart = new Date(`${monthKeyIST(now)}-01T00:00:00+05:30`);

  const where: Prisma.InvoiceWhereInput = {};
  if (get("client")) where.clientId = get("client");

  const [invoices, clients, projects, payments, paidMonth] = await Promise.all([
    prisma.invoice.findMany({
      where,
      include: {
        client: { select: { id: true, name: true, contactEmail: true, contactPhone: true } },
        payments: true,
      },
      orderBy: { dueDate: "desc" },
      take: 150,
    }),
    prisma.client.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.project.findMany({
      where: { status: { notIn: ["COMPLETED", "ARCHIVED"] } },
      orderBy: { name: "asc" },
      select: { id: true, name: true, clientId: true },
    }),
    prisma.payment.findMany({
      orderBy: { paidAt: "desc" },
      take: 8,
      include: {
        invoice: { select: { number: true, client: { select: { id: true, name: true } } } },
        recordedBy: { select: { name: true } },
      },
    }),
    prisma.payment.aggregate({ _sum: { amount: true }, where: { paidAt: { gte: monthStart } } }),
  ]);

  const enriched = invoices.map((inv) => ({
    inv,
    paid: paidSum(inv),
    due: outstanding(inv),
    status: effectiveStatus(inv, now),
  }));

  const statusFilter = get("status");
  const visible = statusFilter ? enriched.filter((e) => e.status === statusFilter) : enriched;

  const open = enriched.filter((e) => e.due > 0);
  const totalOutstanding = open.reduce((s, e) => s + e.due, 0);
  const overdue = open
    .filter((e) => e.inv.dueDate.getTime() < now.getTime())
    .reduce((s, e) => s + e.due, 0);
  const dueThisWeek = open
    .filter((e) => e.inv.dueDate >= todayStart && e.inv.dueDate < weekEnd)
    .reduce((s, e) => s + e.due, 0);

  const latest = await prisma.invoice.findFirst({
    orderBy: { createdAt: "desc" },
    select: { number: true },
  });
  const today = istDateStr(now);

  return (
    <div className="space-y-10 fade-up">
      <div className="grid grid-cols-2 gap-x-6 gap-y-7 md:grid-cols-4">
        <Stat label="Outstanding" value={inr(totalOutstanding)} tone={totalOutstanding > 0 ? "warn" : "ok"} />
        <Stat label="Due this week" value={inr(dueThisWeek)} />
        <Stat label="Overdue" value={inr(overdue)} tone={overdue > 0 ? "danger" : "ok"} />
        <Stat label="Collected this month" value={inr(Number(paidMonth._sum.amount ?? 0))} tone="ok" />
      </div>

      <section className="space-y-4">
        <SectionHeader
          index="01"
          title={`Invoices · ${visible.length}`}
          action={
            <NewInvoiceButton
              clients={clients}
              projects={projects}
              suggestedNumber={suggestNextInvoiceNumber(latest?.number ?? null, now)}
              today={today}
            />
          }
        />
        <div className="flex flex-wrap gap-2">
          <FilterSelect param="status" allLabel="All statuses" options={INVOICE_STATUSES} className="w-40" />
          <FilterSelect
            param="client"
            allLabel="All clients"
            options={clients.map((c) => ({ value: c.id, label: c.name }))}
            className="w-44"
          />
        </div>

        {visible.length === 0 ? (
          <EmptyState title="No invoices match" hint="Loosen the filters or raise a new invoice." />
        ) : (
          <div>
            {visible.map(({ inv, paid, due, status }) => (
              <div
                key={inv.id}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b hairline py-3.5"
              >
                <span className="font-mono text-xs">{inv.number}</span>
                <Link
                  href={`/clients/${inv.client.id}`}
                  className="min-w-0 flex-1 basis-40 truncate text-sm font-medium hover:underline"
                >
                  {inv.client.name}
                </Link>
                <span className="hidden text-xs text-ink-3 lg:inline">
                  {fmtDate(inv.issueDate)} → {fmtDate(inv.dueDate)}
                </span>
                <span className="tabular text-sm">
                  {paid > 0 && due > 0 ? (
                    <>
                      {inr(paid)} <span className="text-ink-3">of</span> {inr(Number(inv.amount))}
                    </>
                  ) : (
                    inr(Number(inv.amount))
                  )}
                </span>
                <Badge tone={toneFor(INVOICE_STATUSES, status)}>
                  {labelFor(INVOICE_STATUSES, status)}
                </Badge>
                {due > 0 && inv.status !== "DRAFT" && (
                  <>
                    <RecordPaymentButton
                      invoice={{ id: inv.id, number: inv.number, outstanding: due }}
                      today={today}
                    />
                    <SendReminderButton
                      invoice={{
                        id: inv.id,
                        number: inv.number,
                        outstanding: due,
                        hasEmail: Boolean(inv.client.contactEmail),
                        hasPhone: Boolean(inv.client.contactPhone),
                      }}
                    />
                  </>
                )}
                {(inv.status === "DRAFT" || (due > 0 && status !== "PAID")) && (
                  <InvoiceStatusButtons invoiceId={inv.id} status={inv.status} />
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <SectionHeader index="02" title="Recent payments" />
        {payments.length === 0 ? (
          <EmptyState title="No payments recorded yet" />
        ) : (
          <div>
            {payments.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b hairline py-3"
              >
                <span className="tabular w-32 shrink-0 font-mono text-xs text-ink-3">
                  {fmtDateTime(p.paidAt)}
                </span>
                <Link
                  href={`/clients/${p.invoice.client.id}`}
                  className="min-w-0 flex-1 truncate text-sm hover:underline"
                >
                  {p.invoice.client.name}
                </Link>
                <span className="font-mono text-xs text-ink-3">{p.invoice.number}</span>
                <span className="eyebrow hidden sm:inline">{p.method.replace("_", " ").toLowerCase()}</span>
                <Avatar name={p.recordedBy.name} className="h-6 w-6 text-[9px]" />
                <span className="tabular w-24 text-right text-sm font-semibold text-ok">
                  +{inr(Number(p.amount))}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
