import { requireUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { Sidebar } from "@/components/shell/sidebar";
import { Topbar } from "@/components/shell/topbar";
import { AppFooter } from "@/components/shell/footer";
import { CommandPalette } from "@/components/shell/command-palette";
import { BottomNav } from "@/components/shell/bottom-nav";
import { ToastProvider } from "@/components/ui/toast";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const [unread, me] = await Promise.all([
    prisma.notification.count({ where: { userId: user.id, readAt: null } }),
    prisma.user.findUnique({ where: { id: user.id }, select: { title: true } }),
  ]);

  return (
    <ToastProvider>
      <div className="flex min-h-dvh">
        <Sidebar user={{ name: user.name, title: me?.title ?? null }} unread={unread} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar user={{ name: user.name, role: user.role }} unread={unread} />
          <main className="mx-auto w-full max-w-app flex-1 px-4 py-6 pb-24 md:px-8 md:py-8 md:pb-10">
            {children}
          </main>
          <AppFooter />
        </div>
      </div>
      <BottomNav />
      <CommandPalette />
    </ToastProvider>
  );
}
