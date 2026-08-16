import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { SectionHeader, EmptyState } from "@/components/ui/feedback";
import {
  MarkAllReadButton,
  NotificationRow,
} from "@/components/notifications/notification-list";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const user = await requireUser();

  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  const unread = notifications.filter((n) => !n.readAt).length;

  return (
    <div className="space-y-6 fade-up">
      <SectionHeader
        index="01"
        title={unread > 0 ? `Notifications · ${unread} unread` : "Notifications"}
        action={<MarkAllReadButton hasUnread={unread > 0} />}
      />

      {notifications.length === 0 ? (
        <EmptyState
          title="All quiet"
          hint="Assignments, payments, and reminders will land here."
        />
      ) : (
        <div>
          {notifications.map((n) => (
            <NotificationRow
              key={n.id}
              n={{
                id: n.id,
                title: n.title,
                body: n.body,
                href: n.href,
                readAt: n.readAt ? n.readAt.toISOString() : null,
                createdAt: n.createdAt.toISOString(),
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
