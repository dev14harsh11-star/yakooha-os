import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import Link from "next/link";
import { TaskBoard, type BoardTask } from "@/components/board/task-board";

export const metadata: Metadata = { title: "Board" };

export default async function BoardPage() {
  const user = await requireUser();

  const tasks = await prisma.task.findMany({
    where: { status: { not: "CANCELLED" } },
    include: {
      assignee: { select: { name: true } },
      client: { select: { name: true } },
      _count: { select: { comments: true } },
    },
    orderBy: [{ dueAt: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }],
    take: 300,
  });

  const cards: BoardTask[] = tasks.map((t) => ({
    id: t.id,
    title: t.title,
    status: t.status,
    priority: t.priority,
    dueAt: t.dueAt ? t.dueAt.toISOString() : null,
    assignee: { name: t.assignee.name },
    client: t.client ? { name: t.client.name } : null,
    comments: t._count.comments,
  }));

  return (
    <div className="fade-up space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1 rounded-xl border border-black/[0.08] bg-white/70 p-1 backdrop-blur">
          <span className="rounded-lg bg-accent-soft px-3.5 py-1.5 text-sm font-medium text-accent">
            Board
          </span>
          <Link
            href="/tasks"
            className="rounded-lg px-3.5 py-1.5 text-sm text-ink-2 transition hover:bg-black/[0.04] hover:text-ink"
          >
            List
          </Link>
        </div>
        <span className="flex-1" />
        <Link
          href="/tasks?new=1"
          className="rounded-lg bg-danger px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:brightness-110"
        >
          + Add task
        </Link>
      </div>
      <TaskBoard initial={cards} me={{ id: user.id, name: user.name }} />
    </div>
  );
}
