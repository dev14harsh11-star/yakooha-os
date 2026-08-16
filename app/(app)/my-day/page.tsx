import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { SectionHeader, EmptyState } from "@/components/ui/feedback";
import { TaskRow } from "@/components/tasks/task-row";
import { NotePanel } from "@/components/notes/note-panel";
import { toTaskRow } from "@/lib/serialize";
import { fmtTime, startOfTodayIST, TZ } from "@/lib/format";

export const metadata: Metadata = { title: "My Day" };

function greeting(now: Date) {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: TZ }).format(now),
  );
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default async function MyDayPage() {
  const session = await requireUser();
  const now = new Date();
  const todayStart = startOfTodayIST(now);
  const tomorrowStart = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);

  const [me, myTasks, myMeetings, notes] = await Promise.all([
    prisma.user.findUnique({ where: { id: session.id }, select: { name: true, title: true } }),
    prisma.task.findMany({
      where: { assigneeId: session.id, status: { notIn: ["COMPLETED", "CANCELLED"] } },
      include: { assignee: { select: { name: true } }, client: { select: { id: true, name: true } } },
      orderBy: [{ dueAt: { sort: "asc", nulls: "last" } }, { priority: "desc" }],
      take: 30,
    }),
    prisma.meeting.findMany({
      where: {
        participants: { some: { userId: session.id } },
        startsAt: { gte: todayStart, lt: tomorrowStart },
      },
      orderBy: { startsAt: "asc" },
      include: { client: { select: { name: true } } },
    }),
    prisma.personalNote.findMany({
      where: { userId: session.id },
      orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
      take: 8,
    }),
  ]);

  const firstName = (me?.name ?? session.name).split(" ")[0];
  const dateLine = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    timeZone: TZ,
  }).format(now);

  const urgent = myTasks.filter((t) => t.dueAt && t.dueAt < tomorrowStart);
  const upNext = myTasks.filter((t) => !t.dueAt || t.dueAt >= tomorrowStart).slice(0, 8);

  return (
    <div className="space-y-10 fade-up">
      <header>
        <p className="eyebrow">{dateLine}</p>
        <h1 className="mt-1.5 text-2xl font-semibold tracking-tight md:text-3xl">
          {greeting(now)}, {firstName}.
        </h1>
        {me?.title && <p className="mt-1 text-sm text-ink-3">{me.title}</p>}
      </header>

      <div className="grid gap-10 lg:grid-cols-5">
        <div className="space-y-10 lg:col-span-3">
          <section className="space-y-3">
            <SectionHeader index="01" title="Due & overdue" />
            {urgent.length === 0 ? (
              <EmptyState title="Nothing due today" hint="A clear runway — pull something forward." />
            ) : (
              <div>
                {urgent.map((t) => (
                  <TaskRow key={t.id} task={toTaskRow(t)} showAssignee={false} />
                ))}
              </div>
            )}
          </section>

          <section className="space-y-3">
            <SectionHeader
              index="02"
              title="Up next"
              action={
                <Link href="/tasks" className="eyebrow hover:text-ink">
                  All tasks →
                </Link>
              }
            />
            {upNext.length === 0 ? (
              <EmptyState title="No queued tasks" />
            ) : (
              <div>
                {upNext.map((t) => (
                  <TaskRow key={t.id} task={toTaskRow(t)} showAssignee={false} />
                ))}
              </div>
            )}
          </section>

          <section className="space-y-3">
            <SectionHeader index="03" title="Today’s meetings" />
            {myMeetings.length === 0 ? (
              <EmptyState title="No meetings today" />
            ) : (
              <ul>
                {myMeetings.map((m) => (
                  <li key={m.id}>
                    <Link
                      href={`/meetings/${m.id}`}
                      className="flex items-baseline gap-3 border-b hairline py-3 transition hover:bg-surface"
                    >
                      <span className="tabular font-mono text-xs text-ink-3">
                        {fmtTime(m.startsAt)}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-sm font-medium">{m.title}</span>
                      {m.client && <span className="text-xs text-ink-3">{m.client.name}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <section className="space-y-3 lg:col-span-2">
          <SectionHeader index="04" title="Private notes" />
          <NotePanel
            notes={notes.map((n) => ({
              id: n.id,
              title: n.title,
              body: n.body,
              createdAt: n.createdAt.toISOString(),
            }))}
          />
        </section>
      </div>
    </div>
  );
}
