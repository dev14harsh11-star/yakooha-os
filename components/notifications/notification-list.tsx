"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { markNotificationRead, markAllNotificationsRead } from "@/lib/actions/notifications";
import { Button } from "@/components/ui/primitives";
import { relTime } from "@/lib/format";
import { cn } from "@/lib/utils";

export type NotificationItem = {
  id: string;
  title: string;
  body: string | null;
  href: string | null;
  readAt: string | null;
  createdAt: string;
};

export function MarkAllReadButton({ hasUnread }: { hasUnread: boolean }) {
  const [pending, startTransition] = useTransition();
  if (!hasUnread) return null;
  return (
    <Button
      size="sm"
      variant="secondary"
      disabled={pending}
      onClick={() => startTransition(async () => void (await markAllNotificationsRead()))}
    >
      {pending ? "Marking…" : "Mark all read"}
    </Button>
  );
}

export function NotificationRow({ n }: { n: NotificationItem }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const unread = !n.readAt;

  const open = () =>
    startTransition(async () => {
      if (unread) await markNotificationRead(n.id);
      if (n.href) router.push(n.href);
    });

  return (
    <button
      type="button"
      onClick={open}
      disabled={pending}
      className={cn(
        "flex w-full items-start gap-3 border-b hairline py-3.5 text-left transition hover:bg-surface",
        pending && "opacity-60",
      )}
    >
      <span
        aria-hidden
        className={cn("mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full", unread ? "bg-accent" : "bg-line")}
      />
      <span className="min-w-0 flex-1">
        <span className={cn("block text-sm", unread ? "font-medium text-ink" : "text-ink-2")}>
          {n.title}
        </span>
        {n.body && <span className="mt-0.5 block truncate text-sm text-ink-3">{n.body}</span>}
      </span>
      <span className="eyebrow mt-1 shrink-0">{relTime(n.createdAt)}</span>
    </button>
  );
}
