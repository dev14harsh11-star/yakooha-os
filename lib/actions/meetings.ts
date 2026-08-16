"use server";

import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { meetingSchema, minutesSchema, firstError } from "@/lib/validation";
import { parseISTDateTime, fmtDateTime } from "@/lib/format";
import { logActivity, notify } from "@/lib/log";
import { revalidateApp } from "./helpers";
import type { ActionState } from "@/lib/types";

export async function createMeeting(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = meetingSchema.safeParse({
    title: formData.get("title"),
    type: formData.get("type") ?? "INTERNAL",
    clientId: formData.get("clientId"),
    projectId: formData.get("projectId"),
    date: formData.get("date"),
    startTime: formData.get("startTime"),
    endTime: formData.get("endTime"),
    location: formData.get("location"),
    agenda: formData.get("agenda"),
    participantIds: formData.getAll("participants").map(String),
  });
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };
  const d = parsed.data;

  const startsAt = parseISTDateTime(d.date, d.startTime);
  const endsAt = d.endTime ? parseISTDateTime(d.date, d.endTime) : null;
  const participantIds = Array.from(new Set([...d.participantIds, user.id]));

  const meeting = await prisma.meeting.create({
    data: {
      title: d.title,
      type: d.type,
      clientId: d.clientId,
      projectId: d.projectId,
      startsAt,
      endsAt,
      location: d.location,
      agenda: d.agenda,
      createdById: user.id,
      participants: { create: participantIds.map((userId) => ({ userId })) },
    },
  });

  await logActivity(prisma, {
    actorId: user.id,
    action: "meeting.created",
    summary: `${user.name} scheduled “${meeting.title}” for ${fmtDateTime(startsAt)}`,
    entityType: "Meeting",
    entityId: meeting.id,
    clientId: d.clientId ?? null,
    projectId: d.projectId ?? null,
  });

  for (const pid of participantIds.filter((p) => p !== user.id)) {
    await notify(prisma, {
      userId: pid,
      type: "MEETING_UPCOMING",
      title: `${user.name} invited you: “${meeting.title}”`,
      body: fmtDateTime(startsAt),
      href: `/meetings/${meeting.id}`,
    });
  }

  revalidateApp();
  return { ok: true, message: "Meeting scheduled" };
}

export async function saveMinutes(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();

  let actionItems: unknown = [];
  try {
    actionItems = JSON.parse(String(formData.get("actionItems") ?? "[]"));
  } catch {
    return { ok: false, error: "Action items are malformed." };
  }

  const parsed = minutesSchema.safeParse({
    meetingId: formData.get("meetingId"),
    discussion: formData.get("discussion"),
    decisions: formData.get("decisions"),
    actionItems,
  });
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };
  const d = parsed.data;

  const meeting = await prisma.meeting.findUnique({ where: { id: d.meetingId } });
  if (!meeting) return { ok: false, error: "Meeting not found." };

  const minute = await prisma.meetingMinute.upsert({
    where: { meetingId: meeting.id },
    create: {
      meetingId: meeting.id,
      discussion: d.discussion,
      decisions: d.decisions,
      createdById: user.id,
    },
    update: { discussion: d.discussion, decisions: d.decisions },
  });

  if (d.actionItems.length > 0) {
    await prisma.meetingActionItem.createMany({
      data: d.actionItems.map((item) => ({
        minuteId: minute.id,
        description: item.description,
        ownerId: item.ownerId,
        dueDate: item.dueDate ? new Date(`${item.dueDate}T18:00:00+05:30`) : null,
      })),
    });
  }

  await logActivity(prisma, {
    actorId: user.id,
    action: "meeting.minutes",
    summary: `${user.name} added meeting minutes for “${meeting.title}”`,
    entityType: "Meeting",
    entityId: meeting.id,
    clientId: meeting.clientId,
    projectId: meeting.projectId,
  });

  revalidateApp();
  return { ok: true, message: "Minutes saved" };
}

/** MOM → Task (§17): converts an action item into a real, assigned task. */
export async function convertActionItem(itemId: string): Promise<ActionState> {
  const user = await requireUser();

  const item = await prisma.meetingActionItem.findUnique({
    where: { id: itemId },
    include: { minute: { include: { meeting: true } } },
  });
  if (!item) return { ok: false, error: "Action item not found." };
  if (item.taskId) return { ok: false, error: "Already converted to a task." };

  const meeting = item.minute.meeting;
  const assigneeId = item.ownerId ?? user.id;

  const task = await prisma.task.create({
    data: {
      title: item.description,
      description: `From meeting minutes: “${meeting.title}”.`,
      assigneeId,
      creatorId: user.id,
      clientId: meeting.clientId,
      projectId: meeting.projectId,
      priority: "MEDIUM",
      status: "TODO",
      dueAt: item.dueDate,
      tags: ["meeting"],
    },
  });

  await prisma.meetingActionItem.update({ where: { id: item.id }, data: { taskId: task.id } });

  await logActivity(prisma, {
    actorId: user.id,
    action: "meeting.action_item.converted",
    summary: `${user.name} converted an action item from “${meeting.title}” into a task`,
    entityType: "Task",
    entityId: task.id,
    clientId: meeting.clientId,
    projectId: meeting.projectId,
    taskId: task.id,
  });

  if (assigneeId !== user.id) {
    await notify(prisma, {
      userId: assigneeId,
      type: "TASK_ASSIGNED",
      title: `Action item from “${meeting.title}” assigned to you`,
      body: task.title,
      href: `/tasks/${task.id}`,
    });
  }

  revalidateApp();
  return { ok: true, message: "Converted to task" };
}
