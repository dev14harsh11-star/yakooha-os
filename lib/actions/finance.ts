"use server";

import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { can, assertPermission } from "@/lib/permissions";
import {
  invoiceSchema, paymentSchema, paymentReminderSchema, expenseSchema, firstError,
} from "@/lib/validation";
import { inr, fmtDate } from "@/lib/format";
import { outstanding as calcOutstanding, paidSum } from "@/lib/finance";
import { logActivity, logAudit, notify } from "@/lib/log";
import { dispatch } from "@/lib/notifications";
import { reminderLimiter } from "@/lib/rate-limit";
import { revalidateApp } from "./helpers";
import type { ActionState } from "@/lib/types";

/* ── Invoices ───────────────────────────────────────────────────────── */

export async function createInvoice(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  assertPermission(can.manageInvoices(user.role));

  const parsed = invoiceSchema.safeParse({
    clientId: formData.get("clientId"),
    projectId: formData.get("projectId"),
    number: formData.get("number"),
    amount: formData.get("amount"),
    issueDate: formData.get("issueDate"),
    dueDate: formData.get("dueDate"),
    status: formData.get("status") ?? "SENT",
    notes: formData.get("notes"),
  });
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };
  const d = parsed.data;

  try {
    const invoice = await prisma.invoice.create({
      data: {
        clientId: d.clientId,
        projectId: d.projectId,
        number: d.number,
        amount: d.amount,
        issueDate: new Date(`${d.issueDate}T00:00:00+05:30`),
        dueDate: new Date(`${d.dueDate}T23:59:00+05:30`),
        status: d.status,
        notes: d.notes,
      },
      include: { client: true },
    });

    await logActivity(prisma, {
      actorId: user.id,
      action: "invoice.created",
      summary: `${user.name} raised invoice ${invoice.number} (${inr(Number(invoice.amount))}) for ${invoice.client.name}`,
      entityType: "Invoice",
      entityId: invoice.id,
      clientId: invoice.clientId,
    });
    await logAudit(prisma, {
      userId: user.id,
      action: "invoice.created",
      entityType: "Invoice",
      entityId: invoice.id,
      after: { number: invoice.number, amount: d.amount, dueDate: d.dueDate, status: d.status },
    });

    revalidateApp();
    return { ok: true, message: `Invoice ${invoice.number} created` };
  } catch (e) {
    if (typeof e === "object" && e !== null && "code" in e && (e as { code: string }).code === "P2002") {
      return { ok: false, error: "That invoice number already exists." };
    }
    throw e;
  }
}

export async function setInvoiceStatus(invoiceId: string, status: string): Promise<ActionState> {
  const user = await requireUser();
  assertPermission(can.manageInvoices(user.role));
  if (!["DRAFT", "SENT", "CANCELLED"].includes(status)) return { ok: false, error: "Invalid status." };

  const before = await prisma.invoice.findUnique({ where: { id: invoiceId } });
  if (!before) return { ok: false, error: "Invoice not found." };

  const invoice = await prisma.invoice.update({
    where: { id: invoiceId },
    data: { status: status as "DRAFT" | "SENT" | "CANCELLED" },
    include: { client: true },
  });

  await logAudit(prisma, {
    userId: user.id,
    action: "invoice.status",
    entityType: "Invoice",
    entityId: invoice.id,
    before: { status: before.status },
    after: { status: invoice.status },
  });
  await logActivity(prisma, {
    actorId: user.id,
    action: "invoice.status",
    summary: `${user.name} marked invoice ${invoice.number} as ${status.toLowerCase()}`,
    entityType: "Invoice",
    entityId: invoice.id,
    clientId: invoice.clientId,
  });

  revalidateApp();
  return { ok: true, message: "Invoice updated" };
}

/* ── Payments ───────────────────────────────────────────────────────── */

export async function recordPayment(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  assertPermission(can.recordPayments(user.role));

  const parsed = paymentSchema.safeParse({
    invoiceId: formData.get("invoiceId"),
    amount: formData.get("amount"),
    paidDate: formData.get("paidDate"),
    method: formData.get("method") ?? "BANK_TRANSFER",
    reference: formData.get("reference"),
  });
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };
  const d = parsed.data;

  const invoice = await prisma.invoice.findUnique({
    where: { id: d.invoiceId },
    include: { payments: true, client: { include: { owner: true } } },
  });
  if (!invoice) return { ok: false, error: "Invoice not found." };
  if (invoice.status === "CANCELLED") return { ok: false, error: "This invoice is cancelled." };

  const amount = Number(d.amount);
  const remaining = calcOutstanding(invoice);
  if (amount <= 0) return { ok: false, error: "Amount must be greater than zero." };
  if (amount > remaining + 0.01) {
    return { ok: false, error: `Only ${inr(remaining)} is outstanding on this invoice.` };
  }

  const totalPaid = paidSum(invoice) + amount;
  const newStatus = totalPaid >= Number(invoice.amount) ? "PAID" : "PARTIALLY_PAID";

  await prisma.$transaction(async (tx) => {
    await tx.payment.create({
      data: {
        invoiceId: invoice.id,
        amount: d.amount,
        paidAt: new Date(`${d.paidDate}T12:00:00+05:30`),
        method: d.method,
        reference: d.reference,
        recordedById: user.id,
      },
    });
    await tx.invoice.update({ where: { id: invoice.id }, data: { status: newStatus } });
    await logAudit(tx, {
      userId: user.id,
      action: "payment.recorded",
      entityType: "Invoice",
      entityId: invoice.id,
      before: { status: invoice.status, paid: paidSum(invoice) },
      after: { status: newStatus, paid: totalPaid, payment: amount },
    });
    await logActivity(tx, {
      actorId: user.id,
      action: "payment.recorded",
      summary: `${user.name} recorded ${inr(amount)} against ${invoice.number} (${invoice.client.name})${newStatus === "PAID" ? " — invoice fully paid" : ""}`,
      entityType: "Invoice",
      entityId: invoice.id,
      clientId: invoice.clientId,
    });
  });

  if (invoice.client.ownerId !== user.id) {
    await notify(prisma, {
      userId: invoice.client.ownerId,
      type: "PAYMENT_RECEIVED",
      title: `${inr(amount)} received from ${invoice.client.name}`,
      body: `Invoice ${invoice.number} · ${newStatus === "PAID" ? "fully paid" : "partially paid"}`,
      href: `/clients/${invoice.clientId}`,
    });
  }

  revalidateApp();
  return { ok: true, message: newStatus === "PAID" ? "Payment recorded — invoice paid in full" : "Payment recorded" };
}

/* ── Payment reminders (§14) ────────────────────────────────────────── */

export async function sendPaymentReminder(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  assertPermission(can.sendPaymentReminders(user.role));
  if (!reminderLimiter.allow(user.id)) {
    return { ok: false, error: "Too many reminders in the last hour. Try again later." };
  }

  const parsed = paymentReminderSchema.safeParse({
    invoiceId: formData.get("invoiceId"),
    channels: formData.getAll("channels").map(String),
    note: formData.get("note"),
  });
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };

  const invoice = await prisma.invoice.findUnique({
    where: { id: parsed.data.invoiceId },
    include: { payments: true, client: true },
  });
  if (!invoice) return { ok: false, error: "Invoice not found." };

  const due = calcOutstanding(invoice);
  if (due <= 0) return { ok: false, error: "Nothing is outstanding on this invoice." };

  const overdue = invoice.dueDate.getTime() < Date.now();
  const greeting = invoice.client.contactName ?? invoice.client.name;
  const body =
    `Hello ${greeting}, a gentle payment reminder from YAKOOHA.\n` +
    `Invoice ${invoice.number}: ${inr(due)} ${overdue ? "was due on" : "is due on"} ${fmtDate(invoice.dueDate)}.` +
    (parsed.data.note ? `\n${parsed.data.note}` : "") +
    `\nThank you — Team YAKOOHA`;
  const subject = `Payment reminder · Invoice ${invoice.number} · ${inr(due)}`;

  const results = [] as { channel: string; status: string; provider: string; error?: string }[];
  for (const channel of parsed.data.channels) {
    const to = channel === "EMAIL" ? invoice.client.contactEmail : invoice.client.contactPhone;
    const r = await dispatch({
      channel,
      to,
      subject,
      body,
      invoiceId: invoice.id,
      sentById: user.id,
    });
    results.push({ channel, status: r.status, provider: r.provider, error: r.error });
  }

  await logActivity(prisma, {
    actorId: user.id,
    action: "payment.reminder",
    summary: `${user.name} sent a payment reminder to ${invoice.client.name} for ${invoice.number} (${inr(due)}) via ${parsed.data.channels.join(", ").toLowerCase()}`,
    entityType: "Invoice",
    entityId: invoice.id,
    clientId: invoice.clientId,
  });

  revalidateApp();

  const summary = results
    .map((r) => {
      const name = r.channel.charAt(0) + r.channel.slice(1).toLowerCase();
      if (r.status === "SENT") return `${name} sent via ${r.provider}`;
      if (r.status === "SKIPPED") return `${name} skipped — ${r.error}`;
      return `${name} failed — ${r.error}`;
    })
    .join(" · ");
  const anySent = results.some((r) => r.status === "SENT");
  return anySent ? { ok: true, message: summary } : { ok: false, error: summary };
}

/* ── Expenses ───────────────────────────────────────────────────────── */

export async function createExpense(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  assertPermission(can.manageExpenses(user.role));

  const parsed = expenseSchema.safeParse({
    amount: formData.get("amount"),
    date: formData.get("date"),
    category: formData.get("category"),
    description: formData.get("description"),
    clientId: formData.get("clientId"),
    projectId: formData.get("projectId"),
    method: formData.get("method") ?? "UPI",
    notes: formData.get("notes"),
  });
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };
  const d = parsed.data;

  const expense = await prisma.expense.create({
    data: {
      amount: d.amount,
      date: new Date(`${d.date}T12:00:00+05:30`),
      category: d.category,
      description: d.description,
      paidById: user.id,
      clientId: d.clientId,
      projectId: d.projectId,
      method: d.method,
      notes: d.notes,
    },
  });

  await logActivity(prisma, {
    actorId: user.id,
    action: "expense.created",
    summary: `${user.name} logged ${inr(Number(expense.amount))} — ${expense.description}`,
    entityType: "Expense",
    entityId: expense.id,
    clientId: d.clientId ?? null,
    projectId: d.projectId ?? null,
  });
  await logAudit(prisma, {
    userId: user.id,
    action: "expense.created",
    entityType: "Expense",
    entityId: expense.id,
    after: { amount: d.amount, category: d.category, description: d.description },
  });

  revalidateApp();
  return { ok: true, message: "Expense logged" };
}
