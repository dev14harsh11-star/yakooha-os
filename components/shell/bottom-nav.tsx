"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sun, SquareKanban, ListTodo, Bell } from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/my-day", label: "My Day", icon: Sun },
  { href: "/board", label: "Board", icon: SquareKanban },
  { href: "/tasks", label: "Tasks", icon: ListTodo },
  { href: "/notifications", label: "Inbox", icon: Bell },
] as const;

/** Trello-style floating pill navigation. */
export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Quick navigation"
      className="fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-full border border-line bg-paper/85 p-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.45)] backdrop-blur-xl print:hidden"
    >
      {ITEMS.map((item) => {
        const active = pathname.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium transition",
              active ? "bg-accent-soft text-accent" : "text-ink-3 hover:bg-surface hover:text-ink",
            )}
          >
            <Icon size={15} />
            <span className={cn(!active && "hidden sm:inline")}>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
