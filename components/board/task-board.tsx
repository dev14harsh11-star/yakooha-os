"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";
import { updateTaskStatus, quickAddTask } from "@/lib/actions/tasks";
import { Badge, Avatar, Button } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { TASK_STATUSES } from "@/lib/constants";
import { dueLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

export type BoardTask = {
  id: string;
  title: string;
  status: string;
  priority: string;
  dueAt: string | null;
  assignee: { name: string };
  client: { name: string } | null;
};

const COLUMNS = TASK_STATUSES.filter((s) => s.value !== "CANCELLED");

const PRIORITY_DOT: Record<string, string> = {
  URGENT: "bg-danger",
  HIGH: "bg-ink",
  MEDIUM: "bg-accent",
  LOW: "bg-line-strong",
};

export function TaskBoard({
  initial,
  me,
}: {
  initial: BoardTask[];
  me: { id: string; name: string };
}) {
  const [tasks, setTasks] = useState(initial);
  const [overCol, setOverCol] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const { toast } = useToast();

  // Re-sync whenever the server sends fresh data (router.refresh / revalidate).
  useEffect(() => setTasks(initial), [initial]);

  function moveTask(id: string, status: string) {
    const task = tasks.find((t) => t.id === id);
    if (!task || task.status === status) return;
    const prev = tasks;
    setTasks((ts) => ts.map((t) => (t.id === id ? { ...t, status } : t)));
    startTransition(async () => {
      const res = await updateTaskStatus(id, status);
      if (!res.ok) {
        setTasks(prev);
        toast(res.error ?? "Couldn't move the card.", "danger");
      }
    });
  }

  return (
    <div className="board-scroll -mx-1 flex items-start gap-3 overflow-x-auto px-1 pb-3">
      {COLUMNS.map((col) => {
        const cards = tasks.filter((t) => t.status === col.value);
        const isOver = overCol === col.value;
        return (
          <section
            key={col.value}
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = "move";
              if (overCol !== col.value) setOverCol(col.value);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node)) setOverCol(null);
            }}
            onDrop={(e) => {
              e.preventDefault();
              setOverCol(null);
              const id = e.dataTransfer.getData("text/plain");
              if (id) moveTask(id, col.value);
            }}
            className={cn(
              "flex max-h-[calc(100dvh-280px)] w-72 shrink-0 flex-col rounded-lg border bg-white/60 backdrop-blur-md transition",
              isOver ? "border-accent/70 bg-accent-soft/40" : "border-line",
            )}
          >
            <header className="flex items-center justify-between px-3 pb-2 pt-3">
              <h3 className="text-sm font-semibold">{col.label}</h3>
              <span className="eyebrow">{cards.length}</span>
            </header>

            <div className="board-scroll flex min-h-[44px] flex-1 flex-col gap-2 overflow-y-auto px-2 pb-2">
              {cards.map((t) => (
                <BoardCard key={t.id} task={t} />
              ))}
            </div>

            <QuickAdd
              status={col.value}
              me={me}
              onOptimistic={(card) => setTasks((ts) => [...ts, card])}
              onRollback={(tmpId) => setTasks((ts) => ts.filter((t) => t.id !== tmpId))}
            />
          </section>
        );
      })}
    </div>
  );
}

function BoardCard({ task }: { task: BoardTask }) {
  const due = task.dueAt ? dueLabel(task.dueAt) : null;
  const done = task.status === "COMPLETED";
  const pending = task.id.startsWith("tmp-");

  return (
    <div
      draggable={!pending}
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", task.id);
        e.dataTransfer.effectAllowed = "move";
      }}
      className={cn(
        "group cursor-grab rounded-md border border-line bg-surface p-3 shadow-sm transition hover:border-line-strong active:cursor-grabbing",
        pending && "opacity-60",
      )}
    >
      <Link
        href={`/tasks/${task.id}`}
        draggable={false}
        onClick={(e) => pending && e.preventDefault()}
        className={cn(
          "block text-sm font-medium leading-snug hover:underline",
          done && "text-ink-3 line-through",
        )}
      >
        {task.title}
      </Link>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <span
          aria-label={`Priority: ${task.priority.toLowerCase()}`}
          title={task.priority.toLowerCase()}
          className={cn("h-2 w-2 rounded-full", PRIORITY_DOT[task.priority] ?? "bg-line-strong")}
        />
        {due && !done && <Badge tone={due.tone}>{due.label}</Badge>}
        {task.client && (
          <span className="eyebrow max-w-[9rem] truncate">{task.client.name}</span>
        )}
        <span className="ml-auto">
          <Avatar name={task.assignee.name} className="h-5 w-5 text-[8px]" />
        </span>
      </div>
    </div>
  );
}

function QuickAdd({
  status,
  me,
  onOptimistic,
  onRollback,
}: {
  status: string;
  me: { id: string; name: string };
  onOptimistic: (card: BoardTask) => void;
  onRollback: (tmpId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [, startTransition] = useTransition();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  function submit() {
    const clean = title.trim();
    if (clean.length < 2) return;
    const tmpId = `tmp-${Date.now()}`;
    onOptimistic({
      id: tmpId,
      title: clean,
      status,
      priority: "MEDIUM",
      dueAt: null,
      assignee: { name: me.name },
      client: null,
    });
    setTitle("");
    startTransition(async () => {
      const res = await quickAddTask(status, clean);
      if (res.ok) {
        router.refresh(); // swaps the temp card for the real one
      } else {
        onRollback(tmpId);
        toast(res.error ?? "Couldn't add the card.", "danger");
      }
    });
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mx-2 mb-2 flex items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-[13px] text-ink-3 transition hover:bg-surface hover:text-ink"
      >
        <Plus size={14} /> Add a card
      </button>
    );
  }

  return (
    <div className="px-2 pb-2">
      <textarea
        ref={inputRef}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            submit();
          }
          if (e.key === "Escape") setOpen(false);
        }}
        rows={2}
        placeholder="Card title… (Enter to add)"
        className="w-full resize-none rounded-md border border-line-strong bg-surface p-2.5 text-sm text-ink placeholder:text-ink-3 focus:border-accent"
      />
      <div className="mt-1.5 flex items-center gap-1.5">
        <Button size="sm" onClick={submit}>
          Add card
        </Button>
        <button
          type="button"
          aria-label="Close"
          onClick={() => setOpen(false)}
          className="rounded p-1.5 text-ink-3 transition hover:bg-surface hover:text-ink"
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
}
