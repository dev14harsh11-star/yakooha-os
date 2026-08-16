import { prisma } from "@/lib/db";
import type { NotificationType, Prisma } from "@prisma/client";

type Db = Prisma.TransactionClient | typeof prisma;

/** Human-readable activity feed entry. */
export async function logActivity(
  db: Db,
  input: {
    actorId: string;
    action: string;
    summary: string;
    entityType: string;
    entityId: string;
    clientId?: string | null;
    projectId?: string | null;
    taskId?: string | null;
  },
) {
  await db.activity.create({ data: input });
}

/** Immutable audit trail for sensitive changes. */
export async function logAudit(
  db: Db,
  input: {
    userId: string;
    action: string;
    entityType: string;
    entityId: string;
    before?: unknown;
    after?: unknown;
  },
) {
  await db.auditLog.create({
    data: {
      userId: input.userId,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      before: input.before === undefined ? undefined : JSON.parse(JSON.stringify(input.before)),
      after: input.after === undefined ? undefined : JSON.parse(JSON.stringify(input.after)),
    },
  });
}

/** In-app notification. */
export async function notify(
  db: Db,
  input: {
    userId: string;
    type: NotificationType;
    title: string;
    body?: string;
    href?: string;
  },
) {
  return db.notification.create({ data: input });
}
