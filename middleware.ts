import NextAuth from "next-auth";
import { authConfig } from "@/lib/auth.config";

// Edge middleware: authentication gate for every route.
// Authorization logic lives in lib/auth.config.ts (`authorized` callback).
export default NextAuth(authConfig).auth;

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|svg|jpg|jpeg|webp|ico)$).*)"],
};
