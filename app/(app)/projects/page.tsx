import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import type { Prisma } from "@prisma/client";
import { EmptyState } from "@/components/ui/feedback";
import { Badge, Avatar } from "@/components/ui/primitives";
import { FilterSelect } from "@/components/ui/filters";
import { ProjectCreateButton } from "@/components/projects/project-form";
import { PROJECT_STATUSES, labelFor, toneFor } from "@/lib/constants";
import { fmtDate, dueLabel } from "@/lib/format";

export const metadata: Metadata = { title: "Projects" };

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function ProjectsPage({ searchParams }: { searchParams: SP }) {
  const user = await requireUser();
  const sp = await searchParams;
  const get = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);

  const where: Prisma.ProjectWhereInput = {};
  if (get("status")) where.status = get("status") as Prisma.ProjectWhereInput["status"];
  else where.status = { not: "ARCHIVED" };
  if (get("client")) where.clientId = get("client");

  const [projects, clients, users] = await Promise.all([
    prisma.project.findMany({
      where,
      include: {
        client: { select: { id: true, name: true } },
        owner: { select: { name: true } },
        _count: { select: { tasks: { where: { status: { notIn: ["COMPLETED", "CANCELLED"] } } } } },
      },
      orderBy: [{ deadline: { sort: "asc", nulls: "last" } }, { updatedAt: "desc" }],
      take: 100,
    }),
    prisma.client.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.user.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);

  return (
    <div className="space-y-6 fade-up">
      <div className="flex flex-wrap items-center gap-2">
        <FilterSelect param="status" allLabel="All active" options={PROJECT_STATUSES} className="w-36" />
        <FilterSelect
          param="client"
          allLabel="All clients"
          options={clients.map((c) => ({ value: c.id, label: c.name }))}
          className="w-44"
        />
        <div className="ml-auto">
          <ProjectCreateButton users={users} clients={clients} defaultOwnerId={user.id} />
        </div>
      </div>

      {projects.length === 0 ? (
        <EmptyState title="No projects here" hint="Adjust the filters or create a new project." />
      ) : (
        <div>
          {projects.map((p) => {
            const d = p.deadline ? dueLabel(p.deadline) : null;
            const open = p.status !== "COMPLETED" && p.status !== "ARCHIVED";
            return (
              <Link
                key={p.id}
                href={`/projects/${p.id}`}
                className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-b hairline py-3.5 transition hover:bg-surface"
              >
                <span className="min-w-0 flex-1 basis-56">
                  <span className="block truncate text-sm font-medium">{p.name}</span>
                  <span className="eyebrow">{p.client.name}</span>
                </span>
                <span className="hidden items-center gap-2 md:flex">
                  <span className="h-1 w-24 bg-line">
                    <span className="block h-1 bg-ink" style={{ width: `${p.progress}%` }} />
                  </span>
                  <span className="tabular font-mono text-[11px] text-ink-3">{p.progress}%</span>
                </span>
                <span className="eyebrow hidden sm:inline">{p._count.tasks} open</span>
                {p.deadline && open && d ? (
                  <Badge tone={d.tone}>{d.label}</Badge>
                ) : p.deadline ? (
                  <span className="text-xs text-ink-3">{fmtDate(p.deadline)}</span>
                ) : null}
                <Avatar name={p.owner.name} />
                <Badge tone={toneFor(PROJECT_STATUSES, p.status)}>
                  {labelFor(PROJECT_STATUSES, p.status)}
                </Badge>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
