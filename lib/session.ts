import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import type { Role } from "@/lib/permissions";

export type SessionUser = { id: string; name: string; email: string; role: Role };

/** Server-side session guard. Redirects to /login when unauthenticated. */
export async function requireUser(): Promise<SessionUser> {
  const session = await auth();
  const u = session?.user;
  if (!u?.id) redirect("/login");
  return {
    id: u.id,
    name: u.name ?? "",
    email: u.email ?? "",
    role: (u.role ?? "EMPLOYEE") as Role,
  };
}
