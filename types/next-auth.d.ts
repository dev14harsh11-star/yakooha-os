import { type DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: "CEO" | "COFOUNDER" | "ADMIN" | "EMPLOYEE";
    } & DefaultSession["user"];
  }
  interface User {
    role?: string;
  }
}
