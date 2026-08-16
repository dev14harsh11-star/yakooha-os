import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { Stat, SectionHeader, EmptyState } from "@/components/ui/feedback";
import { ProjectStatusSelect, ProgressControl } from "@/components/projects/project-controls";
import { ProjectTimeline } from "@/components/projects/timeline";
import { TaskRow } from "@/components/tasks/task-row";
import { TaskCreateButton } from "@/components/tasks/task-form";
import { toTaskRow } from "@/lib/serialize";
import { inr, fmtDate, relTime } from "@/lib/format";

export const metadata: Metadata = { title: "Project" };

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;

  const [project, users] = await Promise.all([
    prisma.project.findUnique({
      where: { id },
      include: {
        client: { select: { id: true, name: true } },
        owner: { select: { name: true } },
        tasks: {
          include: {
            assignee: { select: { name: true } },
            client: { select: { id: true, name: true } },
          },
          orderBy: [{ dueAt: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }],
        },
        activities: { orderBy: { createdAt: "desc" }, take: 8 },
      },
    }),
    prisma.user.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!project) notFound();

  const now = new Date();
  const open = project.tasks.filter((t) => t.status !== "COMPLETED" && t.status !== "CANCELLED");
  const done = project.tasks.filter((t) => t.status === "COMPLETED");
  const markers = project.tasks
    .filter((t) => t.dueAt && t.status !== "CANCELLED")
    .map((t) => ({
      id: t.id,
      label: t.title,
      at: t.dueAt as Date,
      done: t.status === "COMPLETED",
    }));

  return (
    <div className="space-y-10 fade-up">
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/projects" className="eyebrow hover:text-ink">
            ← Projects
          </Link>
          <span className="flex-1" />
          <ProjectStatusSelect projectId={project.id} status={project.status} />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{project.name}</h1>
        <p className="text-sm text-ink-3">
          <Link href={`/clients/${project.client.id}`} className="text-ink-2 hover:underline">
            {project.client.name}
          </Link>{" "}
          · Owner {project.owner.name}
          {project.budget && <> · Budget {inr(Number(project.budget))}</>}
        </p>
        {project.description && (
          <p className="max-w-2xl whitespace-pre-wrap border-l-2 border-line-strong pl-4 text-sm text-ink-2">
            {project.description}
          </p>
        )}
      </header>

      <div className="grid grid-cols-2 gap-x-6 gap-y-7 md:grid-cols-4">
        <Stat label="Open tasks" value={String(open.length)} />
        <Stat label="Completed" value={String(done.length)} />
        <Stat label="Start" value={project.startDate ? fmtDate(project.startDate) : "—"} />
        <Stat
          label="Deadline"
          value={project.deadline ? fmtDate(project.deadline) : "—"}
          tone={project.deadline && project.deadline < now && project.status !== "COMPLETED" ? "danger" : undefined}
        />
      </div>

      <section className="space-y-4">
        <SectionHeader
          index="01"
          title="Timeline"
          action={<ProgressControl projectId={project.id} progress={project.progress} />}
        />
        {project.startDate && project.deadline ? (
          <ProjectTimeline
            start={project.startDate}
            deadline={project.deadline}
            markers={markers}
            now={now}
          />
        ) : (
          <EmptyState
            title="No timeline yet"
            hint="This project needs both a start date and a deadline to draw the rail."
          />
        )}
      </section>

      <section className="space-y-4">
        <SectionHeader
          index="02"
          title={`Tasks · ${open.length} open`}
          action={
            <TaskCreateButton
              users={users}
              clients={[project.client]}
              projects={[{ id: project.id, name: project.name, clientId: project.client.id }]}
              defaultAssigneeId={user.id}
              defaultClientId={project.client.id}
              defaultProjectId={project.id}
              label="Task in project"
            />
          }
        />
        {project.tasks.length === 0 ? (
          <EmptyState title="No tasks yet" hint="Break the project down into its first tasks." />
        ) : (
          <div>
            {[...open, ...done].map((t) => (
              <TaskRow key={t.id} task={toTaskRow(t)} showClient={false} />
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <SectionHeader index="03" title="Activity" />
        {project.activities.length === 0 ? (
          <EmptyState title="No activity yet" />
        ) : (
          <ul className="space-y-3">
            {project.activities.map((a) => (
              <li key={a.id} className="flex gap-3 text-sm">
                <span className="eyebrow mt-0.5 w-16 shrink-0">{relTime(a.createdAt)}</span>
                <span className="text-ink-2">{a.summary}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
