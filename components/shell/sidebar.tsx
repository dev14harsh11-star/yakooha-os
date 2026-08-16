"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeftClose, PanelLeftOpen, LogOut, Settings } from "lucide-react";
import { NAV_ICONS, SearchIcon } from "./nav-icons";
import { NAV, SEARCH_ITEM, SECONDARY_NAV } from "./nav";
import { signOutAction } from "@/lib/actions/account";
import { Avatar } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

/**
 * §12.2–12.3: quiet, precise, lightweight. White frosted rail, black type,
 * #2D2AF0 active indicator, profile anchored at the bottom.
 */
export function Sidebar({
  user,
  unread = 0,
}: {
  user: { name: string; title: string | null };
  unread?: number;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!profileOpen) return;
    const onClick = (e: MouseEvent) => {
      if (!profileRef.current?.contains(e.target as Node)) setProfileOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [profileOpen]);

  const Item = ({
    href,
    label,
    active,
    badge,
  }: {
    href: string;
    label: string;
    active: boolean;
    badge?: number;
  }) => {
    const Icon = NAV_ICONS[href];
    return (
      <span
        className={cn(
          "relative flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition",
          collapsed && "justify-center px-0",
          active ? "bg-accent-soft text-ink" : "text-ink-2 hover:bg-black/[0.04] hover:text-ink",
        )}
      >
        {active && (
          <span className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-accent" aria-hidden />
        )}
        {Icon && (
          <Icon
            size={16}
            strokeWidth={1.9}
            className={cn("shrink-0", active ? "text-accent" : "text-ink-3 group-hover:text-ink-2")}
          />
        )}
        {!collapsed && (
          <span className={cn("flex flex-1 items-center justify-between", active && "font-medium")}>
            {label}
            {badge ? (
              <span className="rounded-md bg-accent-soft px-1.5 py-0.5 font-mono text-[10px] font-medium text-accent">
                {badge > 9 ? "9+" : badge}
              </span>
            ) : null}
          </span>
        )}
      </span>
    );
  };

  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-black/[0.08] bg-surface/80 backdrop-blur-xl transition-[width] md:flex",
        collapsed ? "w-14" : "w-60",
      )}
    >
      <div className={cn("px-4 pb-4 pt-5", collapsed && "px-0 text-center")}>
        <Link href="/overview" className="block" title="YAKOOHA OS">
          {collapsed ? (
            <span className="text-base font-bold">Y</span>
          ) : (
            <Image
              src="/yakooha-wordmark.png"
              alt="Yakooha"
              width={1490}
              height={336}
              priority
              className="h-5 w-auto"
            />
          )}
        </Link>
        {!collapsed && <p className="eyebrow mt-1.5">Operating System</p>}
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-1" aria-label="Primary">
        {NAV.slice(0, 8).map((item) => (
          <Link key={item.href} href={item.href} title={item.label} className="group block py-0.5">
            <Item
              href={item.href}
              label={item.label}
              active={pathname.startsWith(item.href)}
              badge={item.href === "/notifications" ? unread : undefined}
            />
          </Link>
        ))}

        <button
          type="button"
          title="Search (⌘K)"
          onClick={() => window.dispatchEvent(new CustomEvent("yakooha:palette"))}
          className="group block w-full py-0.5 text-left"
        >
          <span
            className={cn(
              "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-ink-2 transition hover:bg-black/[0.04] hover:text-ink",
              collapsed && "justify-center px-0",
            )}
          >
            <SearchIcon size={16} strokeWidth={1.9} className="shrink-0 text-ink-3 group-hover:text-ink-2" />
            {!collapsed && (
              <span className="flex flex-1 items-center justify-between">
                {SEARCH_ITEM.label}
                <span className="rounded-md border border-line px-1.5 font-mono text-[10px] text-ink-3">⌘K</span>
              </span>
            )}
          </span>
        </button>

        {NAV.slice(8).map((item) => (
          <Link key={item.href} href={item.href} title={item.label} className="group block py-0.5">
            <Item href={item.href} label={item.label} active={pathname.startsWith(item.href)} />
          </Link>
        ))}

        {!collapsed && <p className="eyebrow px-3 pb-1 pt-5">Workspace</p>}
        {SECONDARY_NAV.map((item) => (
          <Link key={item.href} href={item.href} title={item.label} className="group block py-0.5">
            <Item href={item.href} label={item.label} active={pathname.startsWith(item.href)} />
          </Link>
        ))}
      </nav>

      {/* §12.16 — user profile anchored at the bottom */}
      <div ref={profileRef} className="relative border-t border-black/[0.08] p-2">
        {profileOpen && (
          <div className="glass absolute bottom-full left-2 right-2 mb-2 overflow-hidden py-1">
            <Link
              href="/settings"
              onClick={() => setProfileOpen(false)}
              className="flex items-center gap-2 px-3 py-2 text-sm text-ink-2 transition hover:bg-black/[0.04] hover:text-ink"
            >
              <Settings size={14} /> Settings
            </Link>
            <form action={signOutAction}>
              <button className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-danger transition hover:bg-danger-soft">
                <LogOut size={14} /> Sign out
              </button>
            </form>
          </div>
        )}
        <button
          type="button"
          onClick={() => setProfileOpen((o) => !o)}
          className={cn(
            "flex w-full items-center gap-2.5 rounded-md p-2 text-left transition hover:bg-black/[0.04]",
            collapsed && "justify-center",
          )}
          aria-label="Account menu"
        >
          <Avatar name={user.name} />
          {!collapsed && (
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium leading-tight">
                {user.name}
              </span>
              <span className="block truncate text-[11px] text-ink-3">
                {user.title ?? "Partner"}
              </span>
            </span>
          )}
        </button>
        <button
          onClick={() => setCollapsed((c) => !c)}
          className={cn(
            "mt-1 flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs text-ink-3 transition hover:bg-black/[0.04] hover:text-ink",
            collapsed && "justify-center px-0",
          )}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <PanelLeftOpen size={14} /> : <PanelLeftClose size={14} />}
          {!collapsed && "Collapse"}
        </button>
      </div>
    </aside>
  );
}
