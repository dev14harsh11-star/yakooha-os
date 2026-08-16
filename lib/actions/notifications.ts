"use server";

import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { revalidateApp } from "./helpers";
import type { ActionState } from "@/lib/types";

export async function markNotificationRead(id: string): Promise<ActionState> {
  const user = await requireUser();
  await prisma.notification.updateMany({
    where: { id, userId: user.id, readAt: null },
    data: { readAt: new Date() },
  });
  revalidateApp();
  return { ok: true };
}

export async function markAllNotificationsRead(): Promise<ActionState> {
  const user = await requireUser();
  await prisma.notification.updateMany({
    where: { userId: user.id, readAt: null },
    data: { readAt: new Date() },
  });
  revalidateApp();
  return { ok: true, message: "All caught up" };
}
