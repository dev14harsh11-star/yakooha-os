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
  const unread = await prisma.notification.count({
    where: { userId: user.id, readAt: null },
  });

  return (
    <ToastProvider>
      <div className="flex min-h-dvh">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar user={{ name: user.name, role: user.role }} unread={unread} />
          <main className="mx-auto w-full max-w-app flex-1 px-3 py-4 pb-24 md:px-6 md:py-6">
            <div className="glass px-4 py-6 md:px-8 md:py-8">{children}</div>
          </main>
          <AppFooter />
        </div>
      </div>
      <BottomNav />
      <CommandPalette />
    </ToastProvider>
  );
}
