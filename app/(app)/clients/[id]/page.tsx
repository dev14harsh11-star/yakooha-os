import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { Stat, SectionHeader, EmptyState } from "@/components/ui/feedback";
import { Badge, Avatar } from "@/components/ui/primitives";
import { ClientStatusSelect } from "@/components/clients/client-controls";
import { TaskRow } from "@/components/tasks/task-row";
import { TaskCreateButton } from "@/components/tasks/task-form";
import {
  NewInvoiceButton,
  RecordPaymentButton,
  SendReminderButton,
  InvoiceStatusButtons,
} from "@/components/finance/finance-dialogs";
import { toTaskRow } from "@/lib/serialize";
import {
  PROJECT_STATUSES,
  INVOICE_STATUSES,
  MEETING_TYPES,
  labelFor,
  toneFor,
} from "@/lib/constants";
import { inr, fmtDate, fmtDateTime, relTime, istDateStr } from "@/lib/format";
import { outstanding, paidSum, effectiveStatus, suggestNextInvoiceNumber } from "@/lib/finance";

export const metadata: Metadata = { title: "Client" };

export default async function ClientWorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;

  const [client, users, latestInvoice] = await Promise.all([
    prisma.client.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, name: true } },
        projects: {
          orderBy: { updatedAt: "desc" },
          include: { _count: { select: { tasks: true } } },
        },
        invoices: {
          where: { status: { not: "CANCELLED" } },
          include: { payments: true },
          orderBy: { dueDate: "desc" },
        },
        meetings: { orderBy: { startsAt: "desc" }, take: 6 },
        activities: { orderBy: { createdAt: "desc" }, take: 10 },
        tasks: {
          where: { status: { notIn: ["COMPLETED", "CANCELLED"] } },
          include: {
            assignee: { select: { name: true } },
            client: { select: { id: true, name: true } },
          },
          orderBy: [{ dueAt: { sort: "asc", nulls: "last" } }],
          take: 40,
        },
      },
    }),
    prisma.user.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.invoice.findFirst({ orderBy: { createdAt: "desc" }, select: { number: true } }),
  ]);
  if (!client) notFound();

  const collected = client.invoices.reduce((s, inv) => s + paidSum(inv), 0);
  const due = client.invoices.reduce((s, inv) => s + outstanding(inv), 0);
  const today = istDateStr();
  const suggested = suggestNextInvoiceNumber(latestInvoice?.number ?? null);

  const byAssignee = users
    .map((u) => ({
      name: u.name,
      tasks: client.tasks.filter((t) => t.assignee.name === u.name),
    }))
    .filter((g) => g.tasks.length > 0);

  const contact = [client.contactName, client.contactEmail, client.contactPhone]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="space-y-10 fade-up">
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/clients" className="eyebrow hover:text-ink">
            ← Clients
          </Link>
          <span className="flex-1" />
          <ClientStatusSelect clientId={client.id} status={client.status} />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{client.name}</h1>
        <p className="text-sm text-ink-3">
          {client.industry && <>{client.industry} · </>}
          Owner {client.owner.name}
          {client.startDate && <> · Since {fmtDate(client.startDate)}</>}
        </p>
        {contact && <p className="text-sm text-ink-2">{contact}</p>}
        {client.notes && (
          <p className="max-w-2xl whitespace-pre-wrap border-l-2 border-line-strong pl-4 text-sm text-ink-2">
            {client.notes}
          </p>
        )}
      </header>

      <div className="grid grid-cols-2 gap-x-6 gap-y-7 md:grid-cols-4">
        <Stat
          label="Contract value"
          value={client.contractValue ? inr(Number(client.contractValue)) : "—"}
        />
        <Stat label="Collected" value={inr(collected)} />
        <Stat label="Outstanding" value={inr(due)} tone={due > 0 ? "warn" : "ok"} />
        <Stat label="Open tasks" value={String(client.tasks.length)} />
      </div>

      {/* 01 — Projects */}
      <section className="space-y-4">
        <SectionHeader index="01" title={`Projects · ${client.projects.length}`} />
        {client.projects.length === 0 ? (
          <EmptyState title="No projects yet" hint="Create one from the Projects section." />
        ) : (
          <div>
            {client.projects.map((p) => (
              <Link
                key={p.id}
                href={`/projects/${p.id}`}
                className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b hairline py-3 transition hover:bg-surface"
              >
                <span className="min-w-0 flex-1 basis-48 truncate text-sm font-medium">
                  {p.name}
                </span>
                <span className="hidden items-center gap-2 sm:flex">
                  <span className="h-1 w-24 bg-line">
                    <span className="block h-1 bg-ink" style={{ width: `${p.progress}%` }} />
                  </span>
                  <span className="tabular font-mono text-[11px] text-ink-3">{p.progress}%</span>
                </span>
                <span className="eyebrow">{p._count.tasks} tasks</span>
                {p.deadline && <span className="text-xs text-ink-3">Due {fmtDate(p.deadline)}</span>}
                <Badge tone={toneFor(PROJECT_STATUSES, p.status)}>
                  {labelFor(PROJECT_STATUSES, p.status)}
                </Badge>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* 02 — Tasks by partner */}
      <section className="space-y-4">
        <SectionHeader
          index="02"
          title="Open tasks"
          action={
            <TaskCreateButton
              users={users}
              clients={[{ id: client.id, name: client.name }]}
              projects={client.projects.map((p) => ({ id: p.id, name: p.name, clientId: client.id }))}
              defaultAssigneeId={user.id}
              defaultClientId={client.id}
              label="Task for this client"
            />
          }
        />
        {byAssignee.length === 0 ? (
          <EmptyState title="No open tasks" hint="Everything for this client is done." />
        ) : (
          <div className="space-y-6">
            {byAssignee.map((g) => (
              <div key={g.name}>
                <p className="eyebrow flex items-center gap-2 pb-1">
                  <Avatar name={g.name} className="h-5 w-5 text-[8px]" />
                  {g.name} · {g.tasks.length}
                </p>
                {g.tasks.map((t) => (
                  <TaskRow key={t.id} task={toTaskRow(t)} showAssignee={false} showClient={false} />
                ))}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 03 — Invoices & payments */}
      <section className="space-y-4">
        <SectionHeader
          index="03"
          title="Invoices & payments"
          action={
            <NewInvoiceButton
              clients={[{ id: client.id, name: client.name }]}
              projects={client.projects.map((p) => ({ id: p.id, name: p.name, clientId: client.id }))}
              defaultClientId={client.id}
              suggestedNumber={suggested}
              today={today}
            />
          }
        />
        {client.invoices.length === 0 ? (
          <EmptyState title="No invoices yet" hint="Raise the first invoice for this client." />
        ) : (
          <div className="space-y-1">
            {client.invoices.map((inv) => {
              const paid = paidSum(inv);
              const rest = outstanding(inv);
              const status = effectiveStatus(inv);
              return (
                <div
                  key={inv.id}
                  className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b hairline py-3"
                >
                  <span className="font-mono text-xs">{inv.number}</span>
                  <span className="text-xs text-ink-3">Due {fmtDate(inv.dueDate)}</span>
                  <span className="flex-1" />
                  <span className="tabular text-sm">
                    {inr(paid)} <span className="text-ink-3">of</span> {inr(Number(inv.amount))}
                  </span>
                  <Badge tone={toneFor(INVOICE_STATUSES, status)}>
                    {labelFor(INVOICE_STATUSES, status)}
                  </Badge>
                  {rest > 0 && inv.status !== "DRAFT" && (
                    <>
                      <RecordPaymentButton
                        invoice={{ id: inv.id, number: inv.number, outstanding: rest }}
                        today={today}
                      />
                      <SendReminderButton
                        invoice={{
                          id: inv.id,
                          number: inv.number,
                          outstanding: rest,
                          hasEmail: Boolean(client.contactEmail),
                          hasPhone: Boolean(client.contactPhone),
                        }}
                      />
                    </>
                  )}
                  {inv.status === "DRAFT" && (
                    <InvoiceStatusButtons invoiceId={inv.id} status={inv.status} />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <div className="grid gap-10 lg:grid-cols-2">
        {/* 04 — Meetings */}
        <section className="space-y-4">
          <SectionHeader index="04" title="Meetings" />
          {client.meetings.length === 0 ? (
            <EmptyState title="No meetings logged" />
          ) : (
            <ul>
              {client.meetings.map((m) => (
                <li key={m.id}>
                  <Link
                    href={`/meetings/${m.id}`}
                    className="flex items-center gap-3 border-b hairline py-2.5 transition hover:bg-surface"
                  >
                    <span className="min-w-0 flex-1 truncate text-sm">{m.title}</span>
                    <Badge tone={toneFor(MEETING_TYPES, m.type)}>
                      {labelFor(MEETING_TYPES, m.type)}
                    </Badge>
                    <span className="tabular text-xs text-ink-3">{fmtDateTime(m.startsAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* 05 — Activity */}
        <section className="space-y-4">
          <SectionHeader index="05" title="Activity" />
          {client.activities.length === 0 ? (
            <EmptyState title="No activity yet" />
          ) : (
            <ul className="space-y-3">
              {client.activities.map((a) => (
                <li key={a.id} className="flex gap-3 text-sm">
                  <span className="eyebrow mt-0.5 w-16 shrink-0">{relTime(a.createdAt)}</span>
                  <span className="text-ink-2">{a.summary}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
