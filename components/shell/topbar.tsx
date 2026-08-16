"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Menu, Search, X } from "lucide-react";
import { NAV } from "./nav";
import { signOutAction } from "@/lib/actions/account";
import { Avatar, Kbd } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

export function Topbar({
  user,
  unread,
}: {
  user: { name: string; role: string };
  unread: number;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const userRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => setMenuOpen(false), [pathname]);

  useEffect(() => {
    if (!userOpen) return;
    const onClick = (e: MouseEvent) => {
      if (!userRef.current?.contains(e.target as Node)) setUserOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [userOpen]);

  const current = NAV.find((n) => pathname.startsWith(n.href));

  return (
    <>
      <header className="sticky top-0 z-40 border-b hairline bg-paper/70 backdrop-blur-xl">
        <div className="mx-auto flex h-14 w-full max-w-app items-center gap-3 px-4 md:px-8">
          <button
            className="rounded p-1.5 text-ink-2 transition hover:bg-line/60 md:hidden"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={18} />
          </button>

          <div className="hidden items-baseline gap-3 md:flex">
            <span className="font-mono text-[11px] text-accent">{current?.index ?? "—"}</span>
            <span className="text-sm font-medium">{current?.label ?? "YAKOOHA"}</span>
          </div>
          <span className="text-sm font-semibold tracking-[0.25em] md:hidden">YAKOOHA</span>

          <div className="flex-1" />

          <button
            onClick={() => window.dispatchEvent(new CustomEvent("yakooha:palette"))}
            className="hidden items-center gap-2 rounded border border-line-strong bg-surface px-3 py-1.5 text-sm text-ink-3 transition hover:border-ink hover:text-ink md:flex"
          >
            <Search size={14} />
            <span>Search</span>
            <Kbd>⌘K</Kbd>
          </button>
          <button
            onClick={() => window.dispatchEvent(new CustomEvent("yakooha:palette"))}
            className="rounded p-1.5 text-ink-2 transition hover:bg-line/60 md:hidden"
            aria-label="Search"
          >
            <Search size={18} />
          </button>

          <Link
            href="/notifications"
            className="relative rounded p-1.5 text-ink-2 transition hover:bg-line/60"
            aria-label={unread > 0 ? `${unread} unread notifications` : "Notifications"}
          >
            <Bell size={18} />
            {unread > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 font-mono text-[9px] text-white">
                {unread > 9 ? "9+" : unread}
              </span>
            )}
          </Link>

          <div className="relative" ref={userRef}>
            <button onClick={() => setUserOpen((o) => !o)} aria-label="Account menu">
              <Avatar name={user.name} />
            </button>
            {userOpen && (
              <div className="fade-up absolute right-0 top-10 z-50 w-52 border border-line-strong bg-surface py-1 shadow-sm">
                <div className="border-b hairline px-3 py-2.5">
                  <p className="truncate text-sm font-medium">{user.name}</p>
                  <p className="eyebrow mt-0.5">{user.role}</p>
                </div>
                <Link
                  href="/settings"
                  className="block px-3 py-2 text-sm text-ink-2 transition hover:bg-line/50 hover:text-ink"
                  onClick={() => setUserOpen(false)}
                >
                  Settings
                </Link>
                <form action={signOutAction}>
                  <button className="w-full px-3 py-2 text-left text-sm text-ink-2 transition hover:bg-line/50 hover:text-ink">
                    Sign out
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Mobile navigation — its own layout, not a shrunken sidebar */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 bg-paper md:hidden">
          <div className="flex h-14 items-center justify-between border-b hairline px-4">
            <span className="text-sm font-semibold tracking-[0.25em]">YAKOOHA</span>
            <button
              onClick={() => setMenuOpen(false)}
              className="rounded p-1.5 text-ink-2"
              aria-label="Close menu"
            >
              <X size={18} />
            </button>
          </div>
          <nav className="px-4 py-4" aria-label="Primary">
            {NAV.map((item) => {
              const active = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-4 border-b hairline py-3.5 text-base",
                    active ? "text-ink" : "text-ink-2",
                  )}
                >
                  <span className={cn("font-mono text-xs", active ? "text-accent" : "text-ink-3")}>
                    {item.index}
                  </span>
                  <span className={cn(active && "font-medium")}>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      )}
    </>
  );
}
