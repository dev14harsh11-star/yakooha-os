"use server";

import { AuthError } from "next-auth";
import bcrypt from "bcryptjs";
import { signIn, signOut } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { profileSchema, passwordSchema, firstError } from "@/lib/validation";
import { logAudit } from "@/lib/log";
import { revalidateApp } from "./helpers";
import type { ActionState } from "@/lib/types";

export async function authenticate(
  _prev: string | undefined,
  formData: FormData,
): Promise<string | undefined> {
  try {
    await signIn("credentials", {
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
      redirectTo: "/overview",
    });
    return undefined;
  } catch (error) {
    if (error instanceof AuthError) {
      return "That email and password combination didn't work.";
    }
    throw error; // NEXT_REDIRECT must propagate
  }
}

export async function signOutAction() {
  await signOut({ redirectTo: "/login" });
}

export async function updateProfile(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = profileSchema.safeParse({
    name: formData.get("name"),
    title: formData.get("title"),
    phone: formData.get("phone"),
  });
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };

  await prisma.user.update({ where: { id: user.id }, data: parsed.data });
  revalidateApp();
  return { ok: true, message: "Profile saved" };
}

export async function changePassword(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = passwordSchema.safeParse({
    current: formData.get("current"),
    next: formData.get("next"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };

  const dbUser = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
  const valid = await bcrypt.compare(parsed.data.current, dbUser.passwordHash);
  if (!valid) return { ok: false, error: "Current password is incorrect." };

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await bcrypt.hash(parsed.data.next, 12) },
  });
  await logAudit(prisma, {
    userId: user.id,
    action: "password.changed",
    entityType: "User",
    entityId: user.id,
  });
  return { ok: true, message: "Password updated" };
}
