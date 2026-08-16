"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { can } from "@/lib/permissions";
import { taskSchema, taskStatusSchema, commentSchema, reminderSchema, firstError } from "@/lib/validation";
import { parseISTDateTime, fmtDateTime } from "@/lib/format";
import { logActivity, notify } from "@/lib/log";
import { revalidateApp } from "./helpers";
import type { ActionState } from "@/lib/types";

const STATUS_LABEL: Record<string, string> = {
  BACKLOG: "Backlog", TODO: "To Do", IN_PROGRESS: "In Progress", WAITING: "Waiting",
  REVIEW: "Review", COMPLETED: "Completed", CANCELLED: "Cancelled",
};

export async function createTask(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = taskSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    assigneeId: formData.get("assigneeId"),
    clientId: formData.get("clientId"),
    projectId: formData.get("projectId"),
    priority: formData.get("priority") ?? "MEDIUM",
    status: formData.get("status") ?? "TODO",
    dueDate: formData.get("dueDate"),
    dueTime: formData.get("dueTime"),
    tags: formData.get("tags"),
  });
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };
  const d = parsed.data;

  const assignee = await prisma.user.findUnique({ where: { id: d.assigneeId } });
  if (!assignee) return { ok: false, error: "Assignee not found." };

  const task = await prisma.task.create({
    data: {
      title: d.title,
      description: d.description,
      assigneeId: d.assigneeId,
      creatorId: user.id,
      clientId: d.clientId,
      projectId: d.projectId,
      priority: d.priority,
      status: d.status,
      dueAt: d.dueDate ? parseISTDateTime(d.dueDate, d.dueTime) : null,
      tags: d.tags ? d.tags.split(",").map((t) => t.trim()).filter(Boolean) : [],
    },
  });

  await logActivity(prisma, {
    actorId: user.id,
    action: "task.created",
    summary: `${user.name} created task “${task.title}”${assignee.id !== user.id ? ` for ${assignee.name}` : ""}`,
    entityType: "Task",
    entityId: task.id,
    clientId: d.clientId ?? null,
    projectId: d.projectId ?? null,
    taskId: task.id,
  });

  if (assignee.id !== user.id) {
    await notify(prisma, {
      userId: assignee.id,
      type: "TASK_ASSIGNED",
      title: `${user.name} assigned you a task`,
      body: task.title + (task.dueAt ? ` · due ${fmtDateTime(task.dueAt)}` : ""),
      href: `/tasks/${task.id}`,
    });
  }

  revalidateApp();
  return { ok: true, message: "Task created" };
}

export async function updateTaskStatus(taskId: string, status: string): Promise<ActionState> {
  const user = await requireUser();
  const parsed = taskStatusSchema.safeParse(status);
  if (!parsed.success) return { ok: false, error: "Invalid status." };

  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (!task) return { ok: false, error: "Task not found." };

  const updated = await prisma.task.update({
    where: { id: taskId },
    data: {
      status: parsed.data,
      completedAt: parsed.data === "COMPLETED" ? new Date() : null,
    },
  });

  await logActivity(prisma, {
    actorId: user.id,
    action: "task.status",
    summary: `${user.name} moved “${task.title}” to ${STATUS_LABEL[parsed.data]}`,
    entityType: "Task",
    entityId: task.id,
    clientId: task.clientId,
    projectId: task.projectId,
    taskId: task.id,
  });

  if (parsed.data === "COMPLETED" && task.creatorId !== user.id) {
    await notify(prisma, {
      userId: task.creatorId,
      type: "TASK_COMPLETED",
      title: `${user.name} completed “${task.title}”`,
      href: `/tasks/${task.id}`,
    });
  }

  revalidateApp();
  return { ok: true, message: `Moved to ${STATUS_LABEL[updated.status]}` };
}

export async function updateTaskMeta(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const taskId = String(formData.get("taskId") ?? "");
  const task = await prisma.task.findUnique({ where: { id: taskId }, include: { assignee: true } });
  if (!task) return { ok: false, error: "Task not found." };

  const assigneeId = String(formData.get("assigneeId") ?? task.assigneeId);
  const priority = String(formData.get("priority") ?? task.priority);
  const dueDate = String(formData.get("dueDate") ?? "");
  const dueTime = String(formData.get("dueTime") ?? "");

  const priorityOk = ["LOW", "MEDIUM", "HIGH", "URGENT"].includes(priority);
  if (!priorityOk) return { ok: false, error: "Invalid priority." };
  const assignee = await prisma.user.findUnique({ where: { id: assigneeId } });
  if (!assignee) return { ok: false, error: "Assignee not found." };

  await prisma.task.update({
    where: { id: taskId },
    data: {
      assigneeId,
      priority: priority as "LOW" | "MEDIUM" | "HIGH" | "URGENT",
      dueAt: dueDate ? parseISTDateTime(dueDate, dueTime || undefined) : null,
    },
  });

  if (assigneeId !== task.assigneeId) {
    await logActivity(prisma, {
      actorId: user.id,
      action: "task.reassigned",
      summary: `${user.name} reassigned “${task.title}” to ${assignee.name}`,
      entityType: "Task",
      entityId: task.id,
      clientId: task.clientId,
      projectId: task.projectId,
      taskId: task.id,
    });
    if (assigneeId !== user.id) {
      await notify(prisma, {
        userId: assigneeId,
        type: "TASK_ASSIGNED",
        title: `${user.name} assigned you a task`,
        body: task.title,
        href: `/tasks/${task.id}`,
      });
    }
  }

  revalidateApp();
  return { ok: true, message: "Task updated" };
}

export async function deleteTask(taskId: string): Promise<ActionState> {
  const user = await requireUser();
  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (!task) return { ok: false, error: "Task not found." };
  if (!can.deleteTask(user.role, task.creatorId === user.id)) {
    return { ok: false, error: "Only the task's creator or the CEO can delete it." };
  }

  await prisma.task.delete({ where: { id: taskId } });
  await logActivity(prisma, {
    actorId: user.id,
    action: "task.deleted",
    summary: `${user.name} deleted task “${task.title}”`,
    entityType: "Task",
    entityId: task.id,
    clientId: task.clientId,
    projectId: task.projectId,
  });

  revalidateApp();
  redirect("/tasks");
}

export async function addComment(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = commentSchema.safeParse({
    taskId: formData.get("taskId"),
    body: formData.get("body"),
  });
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };

  const task = await prisma.task.findUnique({ where: { id: parsed.data.taskId } });
  if (!task) return { ok: false, error: "Task not found." };

  await prisma.taskComment.create({
    data: { taskId: task.id, authorId: user.id, body: parsed.data.body },
  });

  const other = task.assigneeId === user.id ? task.creatorId : task.assigneeId;
  if (other !== user.id) {
    await notify(prisma, {
      userId: other,
      type: "SYSTEM",
      title: `${user.name} commented on “${task.title}”`,
      href: `/tasks/${task.id}`,
    });
  }

  revalidateApp();
  return { ok: true, message: "Comment added" };
}

export async function addReminder(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = reminderSchema.safeParse({
    taskId: formData.get("taskId"),
    date: formData.get("date"),
    time: formData.get("time"),
    channels: formData.getAll("channels").map(String),
  });
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };

  const task = await prisma.task.findUnique({ where: { id: parsed.data.taskId } });
  if (!task) return { ok: false, error: "Task not found." };

  const remindAt = parseISTDateTime(parsed.data.date, parsed.data.time);
  if (remindAt.getTime() < Date.now()) return { ok: false, error: "Pick a time in the future." };

  await prisma.taskReminder.create({
    data: {
      taskId: task.id,
      userId: user.id,
      remindAt,
      channels: parsed.data.channels,
    },
  });

  revalidateApp();
  return { ok: true, message: `Reminder set for ${fmtDateTime(remindAt)}` };
}

/** Board quick-add (Trello-style): a title-only card straight into a column. */
export async function quickAddTask(status: string, title: string): Promise<ActionState> {
  const user = await requireUser();
  const clean = title.trim();
  if (clean.length < 2) return { ok: false, error: "Give the card a short title." };
  if (clean.length > 200) return { ok: false, error: "Keep the title under 200 characters." };
  const column = taskStatusSchema.safeParse(status);
  if (!column.success || column.data === "CANCELLED") {
    return { ok: false, error: "Unknown column." };
  }

  const task = await prisma.task.create({
    data: {
      title: clean,
      status: column.data,
      priority: "MEDIUM",
      assigneeId: user.id,
      creatorId: user.id,
      completedAt: column.data === "COMPLETED" ? new Date() : null,
    },
  });

  await logActivity(prisma, {
    actorId: user.id,
    action: "task.created",
    summary: `${user.name} added “${task.title}” to ${STATUS_LABEL[task.status] ?? task.status}`,
    entityType: "Task",
    entityId: task.id,
  });

  revalidateApp();
  return { ok: true, message: "Card added." };
}
