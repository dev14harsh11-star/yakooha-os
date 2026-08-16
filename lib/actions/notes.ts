"use server";

import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { noteSchema, firstError } from "@/lib/validation";
import { revalidateApp } from "./helpers";
import type { ActionState } from "@/lib/types";

/** Personal notes are private: every query is scoped to the session user. */

export async function createNote(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = noteSchema.safeParse({
    title: formData.get("title"),
    body: formData.get("body"),
  });
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };

  await prisma.personalNote.create({
    data: { userId: user.id, title: parsed.data.title, body: parsed.data.body },
  });
  revalidateApp();
  return { ok: true, message: "Note saved" };
}

export async function deleteNote(id: string): Promise<ActionState> {
  const user = await requireUser();
  await prisma.personalNote.deleteMany({ where: { id, userId: user.id } });
  revalidateApp();
  return { ok: true, message: "Note deleted" };
}
