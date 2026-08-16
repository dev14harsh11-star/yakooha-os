"use server";

import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { can, assertPermission } from "@/lib/permissions";
import { clientSchema, firstError } from "@/lib/validation";
import { logActivity, logAudit } from "@/lib/log";
import { revalidateApp } from "./helpers";
import type { ActionState } from "@/lib/types";

export async function createClient(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  assertPermission(can.manageClients(user.role));

  const parsed = clientSchema.safeParse({
    name: formData.get("name"),
    industry: formData.get("industry"),
    status: formData.get("status") ?? "ACTIVE",
    contactName: formData.get("contactName"),
    contactEmail: formData.get("contactEmail"),
    contactPhone: formData.get("contactPhone"),
    ownerId: formData.get("ownerId"),
    startDate: formData.get("startDate"),
    contractValue: formData.get("contractValue"),
    notes: formData.get("notes"),
  });
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };
  const d = parsed.data;

  const client = await prisma.client.create({
    data: {
      name: d.name,
      industry: d.industry,
      status: d.status,
      contactName: d.contactName,
      contactEmail: d.contactEmail,
      contactPhone: d.contactPhone,
      ownerId: d.ownerId,
      startDate: d.startDate ? new Date(`${d.startDate}T00:00:00+05:30`) : null,
      contractValue: d.contractValue ? d.contractValue : null,
      notes: d.notes,
    },
  });

  await logActivity(prisma, {
    actorId: user.id,
    action: "client.created",
    summary: `${user.name} added client ${client.name}`,
    entityType: "Client",
    entityId: client.id,
    clientId: client.id,
  });
  await logAudit(prisma, {
    userId: user.id,
    action: "client.created",
    entityType: "Client",
    entityId: client.id,
    after: { name: client.name, ownerId: client.ownerId, contractValue: d.contractValue ?? null },
  });

  revalidateApp();
  return { ok: true, message: "Client added" };
}

export async function updateClientStatus(clientId: string, status: string): Promise<ActionState> {
  const user = await requireUser();
  assertPermission(can.manageClients(user.role));
  if (!["LEAD", "ACTIVE", "PAUSED", "CHURNED"].includes(status)) {
    return { ok: false, error: "Invalid status." };
  }

  const before = await prisma.client.findUnique({ where: { id: clientId } });
  if (!before) return { ok: false, error: "Client not found." };

  const client = await prisma.client.update({
    where: { id: clientId },
    data: { status: status as "LEAD" | "ACTIVE" | "PAUSED" | "CHURNED" },
  });

  await logActivity(prisma, {
    actorId: user.id,
    action: "client.status",
    summary: `${user.name} marked ${client.name} as ${status.toLowerCase()}`,
    entityType: "Client",
    entityId: client.id,
    clientId: client.id,
  });
  await logAudit(prisma, {
    userId: user.id,
    action: "client.status",
    entityType: "Client",
    entityId: client.id,
    before: { status: before.status },
    after: { status: client.status },
  });

  revalidateApp();
  return { ok: true, message: "Client updated" };
}
