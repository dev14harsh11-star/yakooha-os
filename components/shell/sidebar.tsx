"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { NAV } from "./nav";
import { cn } from "@/lib/utils";

export function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-dvh shrink-0 flex-col border-r hairline bg-paper/70 backdrop-blur-xl transition-[width] md:flex",
        collapsed ? "w-14" : "w-56",
      )}
    >
      <div className={cn("border-b hairline px-4 py-5", collapsed && "px-0 text-center")}>
        <Link href="/overview" className="block">
          <span className="text-sm font-semibold tracking-[0.3em]">
            {collapsed ? "Y" : "YAKOOHA"}
          </span>
        </Link>
        {!collapsed && <p className="eyebrow mt-1">Operating System</p>}
      </div>

      <nav className="flex-1 overflow-y-auto py-3" aria-label="Primary">
        {NAV.map((item) => {
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              title={item.label}
              className={cn(
                "group flex items-center gap-3 px-4 py-2 text-sm transition",
                collapsed && "justify-center px-0",
                active ? "text-ink" : "text-ink-2 hover:text-ink",
              )}
            >
              <span
                className={cn(
                  "font-mono text-[11px] transition",
                  active ? "text-accent" : "text-ink-3 group-hover:text-ink-2",
                )}
              >
                {item.index}
              </span>
              {!collapsed && (
                <span className={cn(active && "font-medium")}>{item.label}</span>
              )}
            </Link>
          );
        })}
      </nav>

      <button
        onClick={() => setCollapsed((c) => !c)}
        className="flex items-center gap-2 border-t hairline px-4 py-3 text-xs text-ink-3 transition hover:text-ink"
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        {collapsed ? <PanelLeftOpen size={14} /> : <PanelLeftClose size={14} />}
        {!collapsed && "Collapse"}
      </button>
    </aside>
  );
}
