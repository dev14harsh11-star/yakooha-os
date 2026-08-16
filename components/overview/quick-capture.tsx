"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { quickAddTask } from "@/lib/actions/tasks";
import { useToast } from "@/components/ui/toast";

/** §12.12 via the reference's Quick Capture: jot a task, red submit. */
export function QuickCapture() {
  const [title, setTitle] = useState("");
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const { toast } = useToast();

  function submit() {
    const clean = title.trim();
    if (clean.length < 2) return;
    setTitle("");
    startTransition(async () => {
      const res = await quickAddTask("TODO", clean);
      if (res.ok) {
        toast("Task added to To Do");
        router.refresh();
      } else {
        toast(res.error ?? "Couldn't add the task.", "danger");
        setTitle(clean);
      }
      inputRef.current?.focus();
    });
  }

  return (
    <div>
      <div className="mt-3 flex items-center gap-2">
        <input
          ref={inputRef}
          value={title}
          disabled={pending}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          placeholder="Jot down a task…"
          className="h-11 w-full rounded-lg border border-line-strong bg-surface/90 px-3.5 text-sm text-ink outline-none transition placeholder:text-ink-3 focus:border-accent"
        />
        <button
          type="button"
          onClick={submit}
          disabled={pending || title.trim().length < 2}
          aria-label="Add task"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-danger text-white shadow-sm transition hover:brightness-110 disabled:opacity-40"
        >
          <ArrowRight size={17} />
        </button>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
        {[
          { label: "+ Client", href: "/clients?new=1" },
          { label: "+ Meeting", href: "/meetings?new=1" },
          { label: "+ Expense", href: "/expenses?new=1" },
          { label: "+ Invoice", href: "/finance?new=1" },
        ].map((a) => (
          <Link key={a.href} href={a.href} className="text-xs font-medium text-accent hover:underline">
            {a.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
