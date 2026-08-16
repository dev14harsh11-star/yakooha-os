import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { can } from "@/lib/permissions";
import { SectionHeader, EmptyState } from "@/components/ui/feedback";
import { Badge, Avatar } from "@/components/ui/primitives";
import { StatusSelect } from "@/components/tasks/task-row";
import {
  CommentForm,
  ReminderForm,
  TaskMetaForm,
  DeleteTaskButton,
} from "@/components/tasks/task-detail";
import { TASK_PRIORITIES, labelFor, toneFor } from "@/lib/constants";
import { fmtDateTime, relTime, dueLabel, TZ } from "@/lib/format";

export const metadata: Metadata = { title: "Task" };

function istDate(d: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}
function istTime(d: Date) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false }).format(d);
}

export default async function TaskDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;

  const [task, users] = await Promise.all([
    prisma.task.findUnique({
      where: { id },
      include: {
        assignee: { select: { id: true, name: true } },
        creator: { select: { name: true } },
        client: { select: { id: true, name: true } },
        project: { select: { id: true, name: true } },
        comments: { include: { author: { select: { name: true } } }, orderBy: { createdAt: "asc" } },
        reminders: { orderBy: { remindAt: "asc" } },
        actionItem: { include: { minute: { include: { meeting: { select: { id: true, title: true } } } } } },
      },
    }),
    prisma.user.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!task) notFound();

  const due = dueLabel(task.dueAt);
  const canDelete = can.deleteTask(user.role, task.creatorId === user.id);

  return (
    <div className="space-y-8 fade-up">
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/tasks" className="eyebrow hover:text-ink">
            ← Tasks
          </Link>
          <span className="flex-1" />
          <StatusSelect taskId={task.id} status={task.status} />
          {canDelete && <DeleteTaskButton taskId={task.id} />}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={toneFor(TASK_PRIORITIES, task.priority)}>
            {labelFor(TASK_PRIORITIES, task.priority)}
          </Badge>
          {task.dueAt && <Badge tone={due.tone}>{due.label}</Badge>}
          {task.tags.map((t) => (
            <Badge key={t}>{t}</Badge>
          ))}
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">{task.title}</h1>
        <p className="text-sm text-ink-3">
          {task.client ? (
            <>
              <Link href={`/clients/${task.client.id}`} className="text-ink-2 hover:underline">
                {task.client.name}
              </Link>
              {" · "}
            </>
          ) : (
            "Internal · "
          )}
          {task.project && (
            <>
              <Link href={`/projects/${task.project.id}`} className="text-ink-2 hover:underline">
                {task.project.name}
              </Link>
              {" · "}
            </>
          )}
          Created by {task.creator.name} · {fmtDateTime(task.createdAt)}
          {task.dueAt && <> · Due {fmtDateTime(task.dueAt)}</>}
        </p>
        {task.actionItem && (
          <p className="text-sm text-ink-3">
            From minutes of{" "}
            <Link
              href={`/meetings/${task.actionItem.minute.meeting.id}`}
              className="text-ink-2 hover:underline"
            >
              “{task.actionItem.minute.meeting.title}”
            </Link>
          </p>
        )}
      </header>

      {task.description && (
        <p className="max-w-2xl whitespace-pre-wrap border-l-2 border-line-strong pl-4 text-sm leading-relaxed text-ink-2">
          {task.description}
        </p>
      )}

      <div className="grid gap-10 lg:grid-cols-5">
        <section className="space-y-4 lg:col-span-3">
          <SectionHeader index="01" title={`Comments · ${task.comments.length}`} />
          {task.comments.length === 0 ? (
            <EmptyState title="No comments yet" hint="Discussion on this task will appear here." />
          ) : (
            <ul className="space-y-4">
              {task.comments.map((c) => (
                <li key={c.id} className="flex gap-3">
                  <Avatar name={c.author.name} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm">
                      <span className="font-medium">{c.author.name}</span>{" "}
                      <span className="eyebrow ml-1">{relTime(c.createdAt)}</span>
                    </p>
                    <p className="mt-0.5 whitespace-pre-wrap text-sm text-ink-2">{c.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className="border-t hairline pt-4">
            <CommentForm taskId={task.id} />
          </div>
        </section>

        <div className="space-y-10 lg:col-span-2">
          <section className="space-y-4">
            <SectionHeader index="02" title="Details" />
            <TaskMetaForm
              taskId={task.id}
              users={users}
              defaults={{
                assigneeId: task.assignee.id,
                priority: task.priority,
                dueDate: task.dueAt ? istDate(task.dueAt) : "",
                dueTime: task.dueAt ? istTime(task.dueAt) : "",
              }}
            />
          </section>

          <section className="space-y-4">
            <SectionHeader index="03" title="Reminders" />
            {task.reminders.length > 0 && (
              <ul className="space-y-2">
                {task.reminders.map((r) => (
                  <li key={r.id} className="flex items-center gap-2 text-sm text-ink-2">
                    <span className="tabular font-mono text-xs text-ink-3">
                      {fmtDateTime(r.remindAt)}
                    </span>
                    <span className="eyebrow">
                      {r.channels.map((c) => c.replace("_", "-").toLowerCase()).join(" · ")}
                    </span>
                    {r.sentAt ? <Badge tone="ok">Sent</Badge> : <Badge>Scheduled</Badge>}
                  </li>
                ))}
              </ul>
            )}
            <ReminderForm taskId={task.id} />
          </section>
        </div>
      </div>
    </div>
  );
}
