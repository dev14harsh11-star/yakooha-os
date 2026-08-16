import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import type { Prisma } from "@prisma/client";
import { SectionHeader, EmptyState } from "@/components/ui/feedback";
import { FilterSearch, FilterSelect } from "@/components/ui/filters";
import { TaskRow } from "@/components/tasks/task-row";
import { TaskCreateButton } from "@/components/tasks/task-form";
import { toTaskRow } from "@/lib/serialize";
import { TASK_STATUSES, TASK_PRIORITIES } from "@/lib/constants";

export const metadata: Metadata = { title: "Tasks" };

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function TasksPage({ searchParams }: { searchParams: SP }) {
  const user = await requireUser();
  const sp = await searchParams;
  const get = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);

  const where: Prisma.TaskWhereInput = {};
  if (get("status")) where.status = get("status") as Prisma.TaskWhereInput["status"];
  if (get("priority")) where.priority = get("priority") as Prisma.TaskWhereInput["priority"];
  if (get("assignee")) where.assigneeId = get("assignee");
  if (get("client")) where.clientId = get("client");
  if (get("q")) where.title = { contains: get("q"), mode: "insensitive" };

  const [tasks, users, clients, projects] = await Promise.all([
    prisma.task.findMany({
      where,
      include: {
        assignee: { select: { name: true } },
        client: { select: { id: true, name: true } },
      },
      orderBy: [{ dueAt: { sort: "asc", nulls: "last" } }, { createdAt: "desc" }],
      take: 200,
    }),
    prisma.user.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.client.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.project.findMany({
      where: { status: { notIn: ["COMPLETED", "ARCHIVED"] } },
      orderBy: { name: "asc" },
      select: { id: true, name: true, clientId: true },
    }),
  ]);

  const grouped = TASK_STATUSES.map((s) => ({
    ...s,
    tasks: tasks.filter((t) => t.status === s.value),
  })).filter((g) => g.tasks.length > 0);

  const filtering = Boolean(get("status") || get("priority") || get("assignee") || get("client") || get("q"));

  return (
    <div className="space-y-6 fade-up">
      <div className="flex flex-wrap items-center gap-2">
        <div className="mr-1 flex items-center gap-1 rounded-xl border border-black/[0.08] bg-white/70 p-1 backdrop-blur">
          <Link
            href="/board"
            className="rounded-lg px-3 py-1 text-sm text-ink-2 transition hover:bg-black/[0.04] hover:text-ink"
          >
            Board
          </Link>
          <span className="rounded-lg bg-accent-soft px-3 py-1 text-sm font-medium text-accent">List</span>
        </div>
        <FilterSearch placeholder="Search tasks…" />
        <FilterSelect param="status" allLabel="All statuses" options={TASK_STATUSES} className="w-36" />
        <FilterSelect param="priority" allLabel="All priorities" options={TASK_PRIORITIES} className="w-36" />
        <FilterSelect
          param="assignee"
          allLabel="Everyone"
          options={users.map((u) => ({ value: u.id, label: u.name }))}
          className="w-36"
        />
        <FilterSelect
          param="client"
          allLabel="All clients"
          options={clients.map((c) => ({ value: c.id, label: c.name }))}
          className="w-40"
        />
        <div className="ml-auto">
          <TaskCreateButton
            users={users}
            clients={clients}
            projects={projects}
            defaultAssigneeId={user.id}
          />
        </div>
      </div>

      {grouped.length === 0 ? (
        <EmptyState
          title={filtering ? "No tasks match these filters" : "No tasks yet"}
          hint={filtering ? "Loosen a filter or clear the search." : "Create the first task to get the board moving."}
        />
      ) : (
        <div className="space-y-8">
          {grouped.map((g, i) => (
            <section key={g.value} className="space-y-1">
              <SectionHeader
                index={String(i + 1).padStart(2, "0")}
                title={`${g.label} · ${g.tasks.length}`}
              />
              <div>
                {g.tasks.map((t) => (
                  <TaskRow key={t.id} task={toTaskRow(t)} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
