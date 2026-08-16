"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CornerDownLeft, Search } from "lucide-react";
import { searchAll, type SearchResults } from "@/lib/actions/search";
import { cn } from "@/lib/utils";

type Item = { key: string; group: string; name: string; meta?: string; href: string };

const ACTIONS: Item[] = [
  { key: "a1", group: "Actions", name: "Create task", href: "/tasks?new=1" },
  { key: "a2", group: "Actions", name: "Add client", href: "/clients?new=1" },
  { key: "a3", group: "Actions", name: "Create project", href: "/projects?new=1" },
  { key: "a4", group: "Actions", name: "Schedule meeting", href: "/meetings?new=1" },
  { key: "a5", group: "Actions", name: "New invoice", href: "/finance?new=1" },
  { key: "a6", group: "Actions", name: "Log expense", href: "/expenses?new=1" },
  { key: "g1", group: "Go to", name: "Overview", href: "/overview" },
  { key: "g2", group: "Go to", name: "My Day", href: "/my-day" },
  { key: "g3", group: "Go to", name: "Finance", href: "/finance" },
  { key: "g4", group: "Go to", name: "Revenue", href: "/revenue" },
  { key: "g5", group: "Go to", name: "Notifications", href: "/notifications" },
  { key: "g6", group: "Go to", name: "Settings", href: "/settings" },
];

const EMPTY: SearchResults = { clients: [], projects: [], tasks: [], meetings: [] };

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResults>(EMPTY);
  const [active, setActive] = useState(0);
  const [, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
    setResults(EMPTY);
    setActive(0);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
      if (e.key === "Escape") close();
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("yakooha:palette", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("yakooha:palette", onOpen);
    };
  }, [close]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 10);
  }, [open]);

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults(EMPTY);
      return;
    }
    const t = setTimeout(() => {
      startTransition(async () => {
        setResults(await searchAll(query));
      });
    }, 180);
    return () => clearTimeout(t);
  }, [query]);

  const items = useMemo<Item[]>(() => {
    const q = query.trim().toLowerCase();
    const actions = ACTIONS.filter((a) => !q || a.name.toLowerCase().includes(q));
    const found: Item[] = [
      ...results.clients.map((c) => ({ key: `c${c.id}`, group: "Clients", name: c.name, meta: c.meta, href: `/clients/${c.id}` })),
      ...results.projects.map((p) => ({ key: `p${p.id}`, group: "Projects", name: p.name, meta: p.meta, href: `/projects/${p.id}` })),
      ...results.tasks.map((t) => ({ key: `t${t.id}`, group: "Tasks", name: t.name, meta: t.meta, href: `/tasks/${t.id}` })),
      ...results.meetings.map((m) => ({ key: `m${m.id}`, group: "Meetings", name: m.name, meta: m.meta, href: `/meetings/${m.id}` })),
    ];
    return [...found, ...actions];
  }, [query, results]);

  useEffect(() => setActive(0), [items.length, query]);

  const go = useCallback(
    (item: Item | undefined) => {
      if (!item) return;
      close();
      router.push(item.href);
    },
    [close, router],
  );

  if (!open) return null;

  let lastGroup = "";

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-ink/30 px-4 pt-[12vh]"
      onMouseDown={(e) => e.target === e.currentTarget && close()}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        className="fade-up w-full max-w-xl border border-line-strong bg-surface"
      >
        <div className="flex items-center gap-2.5 border-b hairline px-4">
          <Search size={15} className="text-ink-3" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((a) => Math.min(a + 1, items.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((a) => Math.max(a - 1, 0));
              } else if (e.key === "Enter") {
                e.preventDefault();
                go(items[active]);
              }
            }}
            placeholder="Search clients, projects, tasks, meetings…"
            className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-ink-3"
            style={{ outline: "none" }}
          />
        </div>
        <ul className="max-h-[50vh] overflow-y-auto py-1.5" role="listbox">
          {items.length === 0 && (
            <li className="px-4 py-6 text-center text-sm text-ink-3">
              Nothing found. Try a client, project, or task name.
            </li>
          )}
          {items.map((item, i) => {
            const showGroup = item.group !== lastGroup;
            lastGroup = item.group;
            return (
              <li key={item.key}>
                {showGroup && <p className="eyebrow px-4 pb-1 pt-2.5">{item.group}</p>}
                <button
                  role="option"
                  aria-selected={i === active}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => go(item)}
                  className={cn(
                    "flex w-full items-center justify-between gap-3 px-4 py-2 text-left text-sm",
                    i === active ? "bg-line/50 text-ink" : "text-ink-2",
                  )}
                >
                  <span className="truncate">{item.name}</span>
                  <span className="flex shrink-0 items-center gap-2">
                    {item.meta && <span className="text-xs text-ink-3">{item.meta}</span>}
                    {i === active && <CornerDownLeft size={12} className="text-ink-3" />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
