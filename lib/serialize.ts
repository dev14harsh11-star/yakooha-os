import type { TaskRowData } from "@/components/tasks/task-row";

type TaskWithRefs = {
  id: string;
  title: string;
  status: string;
  priority: string;
  dueAt: Date | null;
  assignee: { name: string };
  client?: { id: string; name: string } | null;
};

/** Prisma rows → plain, client-safe objects (Dates → ISO strings). */
export function toTaskRow(t: TaskWithRefs): TaskRowData {
  return {
    id: t.id,
    title: t.title,
    status: t.status,
    priority: t.priority,
    dueAt: t.dueAt ? t.dueAt.toISOString() : null,
    assigneeName: t.assignee.name,
    clientName: t.client?.name ?? null,
    clientId: t.client?.id ?? null,
  };
}
