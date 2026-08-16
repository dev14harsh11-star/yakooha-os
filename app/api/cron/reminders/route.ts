import { prisma } from "@/lib/db";
import { dispatch } from "@/lib/notifications";
import { notify } from "@/lib/log";
import { inr, fmtDate, fmtDateTime } from "@/lib/format";
import { outstanding } from "@/lib/finance";

export const dynamic = "force-dynamic";

/**
 * Scheduled worker (Vercel Cron, see vercel.json).
 *  1. Fires due task reminders across their selected channels.
 *  2. Flips past-due SENT / PARTIALLY_PAID invoices to OVERDUE and
 *     notifies the client owner.
 * Auth: Authorization: Bearer <CRON_SECRET>.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const header = request.headers.get("authorization");
  if (!secret || header !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();

  // 1 — task reminders
  const dueReminders = await prisma.taskReminder.findMany({
    where: { sentAt: null, remindAt: { lte: now } },
    include: { task: true, user: true },
    take: 50,
  });

  let remindersFired = 0;
  for (const r of dueReminders) {
    const title = `Reminder: ${r.task.title}`;
    const body =
      `Reminder from YAKOOHA OS — “${r.task.title}”` +
      (r.task.dueAt ? ` is due ${fmtDateTime(r.task.dueAt)}.` : ".");

    const notification = await notify(prisma, {
      userId: r.userId,
      type: "REMINDER",
      title,
      body: r.task.dueAt ? `Due ${fmtDateTime(r.task.dueAt)}` : undefined,
      href: `/tasks/${r.taskId}`,
    });

    for (const channel of r.channels) {
      if (channel === "IN_APP") continue; // already created above
      await dispatch({
        channel,
        to: channel === "EMAIL" ? r.user.email : r.user.phone,
        subject: title,
        body,
        notificationId: notification.id,
      });
    }

    await prisma.taskReminder.update({ where: { id: r.id }, data: { sentAt: now } });
    remindersFired++;
  }

  // 2 — overdue invoices
  const lateInvoices = await prisma.invoice.findMany({
    where: { status: { in: ["SENT", "PARTIALLY_PAID"] }, dueDate: { lt: now } },
    include: { payments: true, client: true },
    take: 100,
  });

  let invoicesFlagged = 0;
  for (const inv of lateInvoices) {
    const due = outstanding(inv);
    if (due <= 0) continue;
    await prisma.invoice.update({ where: { id: inv.id }, data: { status: "OVERDUE" } });
    await notify(prisma, {
      userId: inv.client.ownerId,
      type: "PAYMENT_OVERDUE",
      title: `${inv.client.name} · ${inr(due)} overdue`,
      body: `Invoice ${inv.number} was due ${fmtDate(inv.dueDate)}`,
      href: `/clients/${inv.clientId}`,
    });
    invoicesFlagged++;
  }

  return Response.json({ ok: true, remindersFired, invoicesFlagged, ranAt: now.toISOString() });
}
