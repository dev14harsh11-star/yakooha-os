"use server";

import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { can, assertPermission } from "@/lib/permissions";
import { projectSchema, firstError } from "@/lib/validation";
import { logActivity, notify } from "@/lib/log";
import { revalidateApp } from "./helpers";
import type { ActionState } from "@/lib/types";

export async function createProject(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  assertPermission(can.manageProjects(user.role));

  const parsed = projectSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description"),
    clientId: formData.get("clientId"),
    ownerId: formData.get("ownerId"),
    status: formData.get("status") ?? "PLANNING",
    startDate: formData.get("startDate"),
    deadline: formData.get("deadline"),
    budget: formData.get("budget"),
  });
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };
  const d = parsed.data;

  const project = await prisma.project.create({
    data: {
      name: d.name,
      description: d.description,
      clientId: d.clientId,
      ownerId: d.ownerId,
      status: d.status,
      startDate: d.startDate ? new Date(`${d.startDate}T00:00:00+05:30`) : null,
      deadline: d.deadline ? new Date(`${d.deadline}T23:59:00+05:30`) : null,
      budget: d.budget ? d.budget : null,
      members: { create: [{ userId: d.ownerId }] },
    },
    include: { client: true },
  });

  await logActivity(prisma, {
    actorId: user.id,
    action: "project.created",
    summary: `${user.name} started project “${project.name}” for ${project.client.name}`,
    entityType: "Project",
    entityId: project.id,
    clientId: project.clientId,
    projectId: project.id,
  });

  revalidateApp();
  return { ok: true, message: "Project created" };
}

const PROJECT_STATUSES = ["PLANNING", "ACTIVE", "ON_HOLD", "AT_RISK", "COMPLETED", "ARCHIVED"] as const;

export async function updateProjectStatus(projectId: string, status: string): Promise<ActionState> {
  const user = await requireUser();
  assertPermission(can.manageProjects(user.role));
  if (!PROJECT_STATUSES.includes(status as (typeof PROJECT_STATUSES)[number])) {
    return { ok: false, error: "Invalid status." };
  }

  const project = await prisma.project.update({
    where: { id: projectId },
    data: {
      status: status as (typeof PROJECT_STATUSES)[number],
      progress: status === "COMPLETED" ? 100 : undefined,
    },
  });

  await logActivity(prisma, {
    actorId: user.id,
    action: "project.status",
    summary: `${user.name} set “${project.name}” to ${status.replace("_", " ").toLowerCase()}`,
    entityType: "Project",
    entityId: project.id,
    clientId: project.clientId,
    projectId: project.id,
  });

  if (project.ownerId !== user.id) {
    await notify(prisma, {
      userId: project.ownerId,
      type: "PROJECT_STATUS",
      title: `“${project.name}” is now ${status.replace("_", " ").toLowerCase()}`,
      href: `/projects/${project.id}`,
    });
  }

  revalidateApp();
  return { ok: true, message: "Project updated" };
}

export async function updateProjectProgress(projectId: string, progress: number): Promise<ActionState> {
  const user = await requireUser();
  assertPermission(can.manageProjects(user.role));
  const value = Math.max(0, Math.min(100, Math.round(progress)));

  await prisma.project.update({ where: { id: projectId }, data: { progress: value } });
  revalidateApp();
  return { ok: true, message: `Progress set to ${value}%` };
}
