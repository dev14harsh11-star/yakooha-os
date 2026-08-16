"use server";

import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";

export type SearchResults = {
  clients: { id: string; name: string; meta: string }[];
  projects: { id: string; name: string; meta: string }[];
  tasks: { id: string; name: string; meta: string }[];
  meetings: { id: string; name: string; meta: string }[];
};

/** Global search across clients, projects, tasks, meetings (⌘K palette). */
export async function searchAll(query: string): Promise<SearchResults> {
  await requireUser();
  const q = query.trim();
  const empty: SearchResults = { clients: [], projects: [], tasks: [], meetings: [] };
  if (q.length < 2) return empty;

  const [clients, projects, tasks, meetings] = await Promise.all([
    prisma.client.findMany({
      where: { name: { contains: q, mode: "insensitive" } },
      take: 5,
      select: { id: true, name: true, industry: true, status: true },
    }),
    prisma.project.findMany({
      where: { name: { contains: q, mode: "insensitive" } },
      take: 5,
      select: { id: true, name: true, client: { select: { name: true } } },
    }),
    prisma.task.findMany({
      where: { title: { contains: q, mode: "insensitive" } },
      take: 6,
      orderBy: { updatedAt: "desc" },
      select: { id: true, title: true, status: true, assignee: { select: { name: true } } },
    }),
    prisma.meeting.findMany({
      where: { title: { contains: q, mode: "insensitive" } },
      take: 4,
      orderBy: { startsAt: "desc" },
      select: { id: true, title: true, startsAt: true },
    }),
  ]);

  return {
    clients: clients.map((c) => ({ id: c.id, name: c.name, meta: c.industry ?? c.status.toLowerCase() })),
    projects: projects.map((p) => ({ id: p.id, name: p.name, meta: p.client.name })),
    tasks: tasks.map((t) => ({ id: t.id, name: t.title, meta: `${t.assignee.name} · ${t.status.replace("_", " ").toLowerCase()}` })),
    meetings: meetings.map((m) => ({
      id: m.id,
      name: m.title,
      meta: new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", timeZone: "Asia/Kolkata" }).format(m.startsAt),
    })),
  };
}
