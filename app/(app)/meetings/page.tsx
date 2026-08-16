import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { SectionHeader, EmptyState } from "@/components/ui/feedback";
import { Badge, Avatar } from "@/components/ui/primitives";
import { MeetingCreateButton } from "@/components/meetings/meeting-forms";
import { MEETING_TYPES, labelFor, toneFor } from "@/lib/constants";
import { fmtDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "Meetings" };

export default async function MeetingsPage() {
  await requireUser();
  const now = new Date();

  const [upcoming, past, users, clients, projects] = await Promise.all([
    prisma.meeting.findMany({
      where: { startsAt: { gte: now } },
      orderBy: { startsAt: "asc" },
      take: 30,
      include: {
        client: { select: { name: true } },
        participants: { include: { user: { select: { name: true } } } },
        minute: { select: { id: true } },
      },
    }),
    prisma.meeting.findMany({
      where: { startsAt: { lt: now } },
      orderBy: { startsAt: "desc" },
      take: 20,
      include: {
        client: { select: { name: true } },
        participants: { include: { user: { select: { name: true } } } },
        minute: { select: { id: true } },
      },
    }),
    prisma.user.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.client.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.project.findMany({
      where: { status: { notIn: ["COMPLETED", "ARCHIVED"] } },
      orderBy: { name: "asc" },
      select: { id: true, name: true, clientId: true },
    }),
  ]);

  const Row = ({ m, past: isPast }: { m: (typeof upcoming)[number]; past?: boolean }) => (
    <Link
      href={`/meetings/${m.id}`}
      className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-b hairline py-3.5 transition hover:bg-surface"
    >
      <span className="tabular w-36 shrink-0 font-mono text-xs text-ink-3">
        {fmtDateTime(m.startsAt)}
      </span>
      <span className="min-w-0 flex-1 basis-48 truncate text-sm font-medium">{m.title}</span>
      {m.client && <span className="hidden text-xs text-ink-3 sm:inline">{m.client.name}</span>}
      <span className="flex -space-x-1.5">
        {m.participants.slice(0, 3).map((p) => (
          <Avatar key={p.userId} name={p.user.name} className="h-6 w-6 text-[9px]" />
        ))}
      </span>
      {isPast && (m.minute ? <Badge tone="ok">Minutes</Badge> : <Badge tone="warn">No minutes</Badge>)}
      <Badge tone={toneFor(MEETING_TYPES, m.type)}>{labelFor(MEETING_TYPES, m.type)}</Badge>
    </Link>
  );

  return (
    <div className="space-y-10 fade-up">
      <div className="flex justify-end">
        <MeetingCreateButton users={users} clients={clients} projects={projects} />
      </div>

      <section className="space-y-3">
        <SectionHeader index="01" title={`Upcoming · ${upcoming.length}`} />
        {upcoming.length === 0 ? (
          <EmptyState title="Nothing on the calendar" hint="Schedule the next sync or client call." />
        ) : (
          <div>
            {upcoming.map((m) => (
              <Row key={m.id} m={m} />
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <SectionHeader index="02" title="Past" />
        {past.length === 0 ? (
          <EmptyState title="No past meetings" />
        ) : (
          <div>
            {past.map((m) => (
              <Row key={m.id} m={m} past />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
