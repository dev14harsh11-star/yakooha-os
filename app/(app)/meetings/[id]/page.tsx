import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { SectionHeader, EmptyState } from "@/components/ui/feedback";
import { Badge, Avatar } from "@/components/ui/primitives";
import { MinutesForm, ConvertActionItemButton } from "@/components/meetings/meeting-forms";
import { MEETING_TYPES, TASK_STATUSES, labelFor, toneFor } from "@/lib/constants";
import { fmtDate, fmtDateTime, fmtTime } from "@/lib/format";

export const metadata: Metadata = { title: "Meeting" };

export default async function MeetingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireUser();
  const { id } = await params;

  const [meeting, users] = await Promise.all([
    prisma.meeting.findUnique({
      where: { id },
      include: {
        client: { select: { id: true, name: true } },
        project: { select: { id: true, name: true } },
        createdBy: { select: { name: true } },
        participants: { include: { user: { select: { name: true } } } },
        minute: {
          include: {
            actionItems: {
              orderBy: { createdAt: "asc" },
              include: {
                owner: { select: { name: true } },
                task: { select: { id: true, status: true } },
              },
            },
          },
        },
      },
    }),
    prisma.user.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!meeting) notFound();

  const minute = meeting.minute;

  return (
    <div className="space-y-10 fade-up">
      <header className="space-y-3">
        <div className="flex items-center gap-2">
          <Link href="/meetings" className="eyebrow hover:text-ink">
            ← Meetings
          </Link>
          <span className="flex-1" />
          <Badge tone={toneFor(MEETING_TYPES, meeting.type)}>
            {labelFor(MEETING_TYPES, meeting.type)}
          </Badge>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{meeting.title}</h1>
        <p className="text-sm text-ink-3">
          {fmtDateTime(meeting.startsAt)}
          {meeting.endsAt && <> – {fmtTime(meeting.endsAt)}</>}
          {meeting.location && <> · {meeting.location}</>}
          {meeting.client && (
            <>
              {" · "}
              <Link href={`/clients/${meeting.client.id}`} className="text-ink-2 hover:underline">
                {meeting.client.name}
              </Link>
            </>
          )}
          {meeting.project && (
            <>
              {" · "}
              <Link href={`/projects/${meeting.project.id}`} className="text-ink-2 hover:underline">
                {meeting.project.name}
              </Link>
            </>
          )}
        </p>
        <div className="flex items-center gap-2">
          <span className="eyebrow">With</span>
          <span className="flex -space-x-1.5">
            {meeting.participants.map((p) => (
              <Avatar key={p.userId} name={p.user.name} />
            ))}
          </span>
          <span className="eyebrow">· organised by {meeting.createdBy.name}</span>
        </div>
      </header>

      {meeting.agenda && (
        <section className="space-y-3">
          <SectionHeader index="01" title="Agenda" />
          <p className="max-w-2xl whitespace-pre-wrap text-sm leading-relaxed text-ink-2">
            {meeting.agenda}
          </p>
        </section>
      )}

      <section className="space-y-4">
        <SectionHeader index={meeting.agenda ? "02" : "01"} title="Minutes" />
        {minute ? (
          <div className="max-w-2xl space-y-5">
            <div>
              <p className="eyebrow mb-1">Discussion</p>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink-2">
                {minute.discussion}
              </p>
            </div>
            {minute.decisions && (
              <div>
                <p className="eyebrow mb-1">Decisions</p>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink-2">
                  {minute.decisions}
                </p>
              </div>
            )}
          </div>
        ) : (
          <EmptyState
            title="No minutes yet"
            hint="Capture the discussion below — action items can become tasks in one click."
          />
        )}
      </section>

      {minute && minute.actionItems.length > 0 && (
        <section className="space-y-3">
          <SectionHeader
            index={meeting.agenda ? "03" : "02"}
            title={`Action items · ${minute.actionItems.length}`}
          />
          <div>
            {minute.actionItems.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b hairline py-3"
              >
                <span className="min-w-0 flex-1 basis-52 text-sm">{item.description}</span>
                <span className="eyebrow">{item.owner ? item.owner.name : "Unassigned"}</span>
                {item.dueDate && (
                  <span className="text-xs text-ink-3">by {fmtDate(item.dueDate)}</span>
                )}
                {item.task ? (
                  <Link href={`/tasks/${item.task.id}`} className="flex items-center gap-2">
                    <Badge tone={toneFor(TASK_STATUSES, item.task.status)}>
                      {labelFor(TASK_STATUSES, item.task.status)}
                    </Badge>
                    <span className="text-xs text-ink-2 underline-offset-2 hover:underline">
                      Open task
                    </span>
                  </Link>
                ) : (
                  <ConvertActionItemButton itemId={item.id} />
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-4">
        <SectionHeader
          index={String((meeting.agenda ? 3 : 2) + (minute && minute.actionItems.length > 0 ? 1 : 0)).padStart(2, "0")}
          title={minute ? "Update minutes" : "Write minutes"}
        />
        <div className="max-w-2xl">
          <MinutesForm
            meetingId={meeting.id}
            users={users}
            defaultDiscussion={minute?.discussion ?? undefined}
            defaultDecisions={minute?.decisions ?? undefined}
            hasMinutes={Boolean(minute)}
          />
        </div>
      </section>
    </div>
  );
}
