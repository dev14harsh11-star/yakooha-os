import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh flex-col bg-paper">
      <div className="flex flex-1 items-center justify-center px-6">
        <div className="w-full max-w-sm fade-up">
          <p className="eyebrow">Internal Operating System</p>
          <h1 className="mt-3 text-2xl font-semibold tracking-[0.3em]">YAKOOHA</h1>
          <div className="mt-10 border-t hairline pt-8">
            <LoginForm />
          </div>
        </div>
      </div>
      <footer className="border-t hairline px-6 py-4">
        <p className="eyebrow">© {new Date().getFullYear()} YAKOOHA — Partners only</p>
      </footer>
    </main>
  );
}
