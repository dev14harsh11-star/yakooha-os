import type { NextAuthConfig } from "next-auth";

/**
 * Edge-safe Auth.js config: no Prisma, no bcrypt.
 * Imported by middleware.ts. The Credentials provider (which needs Node APIs)
 * is added in lib/auth.ts.
 */
export const authConfig = {
  pages: { signIn: "/login" },
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 7 },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const loggedIn = !!auth?.user;
      const path = nextUrl.pathname;
      const isPublic =
        path.startsWith("/login") ||
        path.startsWith("/api/health") ||
        path.startsWith("/api/cron"); // cron self-guards with CRON_SECRET

      if (isPublic) {
        if (loggedIn && path.startsWith("/login")) {
          return Response.redirect(new URL("/overview", nextUrl));
        }
        return true;
      }
      return loggedIn; // false → redirect to pages.signIn
    },
    jwt({ token, user }) {
      if (user) {
        token.id = (user as { id?: string }).id;
        token.role = (user as { role?: string }).role;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as "CEO" | "COFOUNDER" | "ADMIN" | "EMPLOYEE";
      }
      return session;
    },
  },
  providers: [], // filled in lib/auth.ts
} satisfies NextAuthConfig;
