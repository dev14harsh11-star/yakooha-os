"use server";

import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { revalidateApp } from "./helpers";
import type { ActionState } from "@/lib/types";

/**
 * Danger zone (CEO only): wipe every business record — clients, projects,
 * tasks, meetings, finance, notes, notifications, activity — while keeping
 * the three partner accounts (and their passwords) intact. Also aligns
 * partner display names/titles with the §12.16 spec.
 */
export async function clearDemoData(): Promise<ActionState> {
  const user = await requireUser();
  if (user.role !== "CEO") {
    return { ok: false, error: "Only the CEO can clear workspace data." };
  }

  await prisma.$transaction([
    prisma.notificationDelivery.deleteMany({}),
    prisma.notification.deleteMany({}),
    prisma.activity.deleteMany({}),
    prisma.auditLog.deleteMany({}),
    prisma.payment.deleteMany({}),
    prisma.invoice.deleteMany({}),
    prisma.expense.deleteMany({}),
    prisma.taskReminder.deleteMany({}),
    prisma.taskComment.deleteMany({}),
    prisma.meetingActionItem.deleteMany({}),
    prisma.meetingMinute.deleteMany({}),
    prisma.meetingParticipant.deleteMany({}),
    prisma.meeting.deleteMany({}),
    prisma.attachment.deleteMany({}),
    prisma.task.deleteMany({}),
    prisma.projectMember.deleteMany({}),
    prisma.project.deleteMany({}),
    prisma.client.deleteMany({}),
    prisma.personalNote.deleteMany({}),
    prisma.user.updateMany({
      where: { email: "yash@yakooha.com" },
      data: { name: "Yask Maske", title: "Co-Founder · Meta Ads" },
    }),
    prisma.user.updateMany({
      where: { email: "kunal@yakooha.com" },
      data: { name: "Kunal Dalvi", title: "Co-Founder · SEO & Content" },
    }),
  ]);

  revalidateApp();
  return { ok: true, message: "Workspace cleared — you're starting fresh." };
}
