"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Menu, Plus, Search, X } from "lucide-react";
import { NAV, SECONDARY_NAV } from "./nav";
import { NAV_ICONS } from "./nav-icons";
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
  const [addOpen, setAddOpen] = useState(false);
  const userRef = useRef<HTMLDivElement>(null);
  const addRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => setMenuOpen(false), [pathname]);

  useEffect(() => {
    if (!userOpen && !addOpen) return;
    const onClick = (e: MouseEvent) => {
      if (!userRef.current?.contains(e.target as Node)) setUserOpen(false);
      if (!addRef.current?.contains(e.target as Node)) setAddOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [userOpen, addOpen]);

  useEffect(() => setAddOpen(false), [pathname]);

  const QUICK_ADD = [
    { label: "Create task", href: "/tasks?new=1" },
    { label: "Add client", href: "/clients?new=1" },
    { label: "New project", href: "/projects?new=1" },
    { label: "Schedule meeting", href: "/meetings?new=1" },
    { label: "Log expense", href: "/expenses?new=1" },
    { label: "New invoice", href: "/finance?new=1" },
  ];

  const current =
    NAV.find((n) => pathname.startsWith(n.href)) ??
    SECONDARY_NAV.find((n) => pathname.startsWith(n.href));
  const CurrentIcon = current ? NAV_ICONS[current.href] : undefined;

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

          <div className="hidden items-center gap-2 md:flex">
            {CurrentIcon && <CurrentIcon size={15} strokeWidth={2} className="text-accent" />}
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

          {/* §12.17 — Quick Add: the strongest action, red with white icon/text */}
          <div className="relative" ref={addRef}>
            <button
              onClick={() => setAddOpen((o) => !o)}
              className="flex h-8 items-center gap-1.5 rounded-md bg-danger px-3 text-sm font-medium text-white shadow-sm transition hover:brightness-110"
              aria-label="Quick add"
            >
              <Plus size={15} />
              <span className="hidden sm:inline">New</span>
            </button>
            {addOpen && (
              <div className="glass fade-up absolute right-0 top-10 z-50 w-48 overflow-hidden py-1">
                {QUICK_ADD.map((a) => (
                  <Link
                    key={a.href}
                    href={a.href}
                    onClick={() => setAddOpen(false)}
                    className="block px-3 py-2 text-sm text-ink-2 transition hover:bg-black/[0.04] hover:text-ink"
                  >
                    {a.label}
                  </Link>
                ))}
              </div>
            )}
          </div>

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
              <div className="glass fade-up absolute right-0 top-10 z-50 w-52 overflow-hidden py-1">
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
                  {(() => {
                    const Icon = NAV_ICONS[item.href];
                    return Icon ? (
                      <Icon size={17} className={active ? "text-accent" : "text-ink-3"} />
                    ) : (
                      <span className="w-4" />
                    );
                  })()}
                  <span className={cn(active && "font-medium")}>{item.label}</span>
                </Link>
              );
            })}
            <p className="eyebrow pb-1 pt-5">Workspace</p>
            {SECONDARY_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-4 border-b hairline py-3.5 text-base text-ink-2"
              >
                {(() => {
                  const Icon = NAV_ICONS[item.href];
                  return Icon ? <Icon size={17} className="text-ink-3" /> : <span className="w-4" />;
                })()}
                <span>{item.label}</span>
              </Link>
            ))}
          </nav>
        </div>
      )}
    </>
  );
}
