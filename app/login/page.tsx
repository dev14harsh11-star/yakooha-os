import Image from "next/image";
import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh flex-col bg-paper">
      <div className="flex flex-1 items-center justify-center px-6">
        <div className="w-full max-w-sm fade-up">
          <p className="eyebrow">Internal Operating System</p>
          <h1 className="mt-3"><Image src="/yakooha-wordmark.png" alt="Yakooha" width={1490} height={336} priority className="h-8 w-auto" /></h1>
          <div className="glass mt-10 p-6 sm:p-8">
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
