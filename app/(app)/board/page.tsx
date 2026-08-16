import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { TaskBoard, type BoardTask } from "@/components/board/task-board";

export const metadata: Metadata = { title: "Board" };

export default async function BoardPage() {
  const user = await requireUser();

  const tasks = await prisma.task.findMany({
    where: { status: { not: "CANCELLED" } },
    include: {
      assignee: { select: { name: true } },
      client: { select: { name: true } },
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
  }));

  return (
    <div className="fade-up space-y-4">
      <p className="eyebrow">
        Drag cards between columns — changes save instantly · click a card to open it
      </p>
      <TaskBoard initial={cards} me={{ id: user.id, name: user.name }} />
    </div>
  );
}
