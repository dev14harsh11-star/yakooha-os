"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, X, Calendar, MessageSquare } from "lucide-react";
import { updateTaskStatus, quickAddTask } from "@/lib/actions/tasks";
import { Avatar, Button } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { TASK_STATUSES } from "@/lib/constants";
import { TZ } from "@/lib/format";
import { cn } from "@/lib/utils";

export type BoardTask = {
  id: string;
  title: string;
  status: string;
  priority: string;
  dueAt: string | null;
  assignee: { name: string };
  client: { name: string } | null;
  comments: number;
};

const COLUMNS = TASK_STATUSES.filter((s) => s.value !== "CANCELLED");

const PRIORITY_DOT: Record<string, string> = {
  URGENT: "bg-danger",
  HIGH: "bg-ink",
  MEDIUM: "bg-accent",
  LOW: "bg-line-strong",
};

const shortDate = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", timeZone: TZ }).format(
    new Date(iso),
  );

export function TaskBoard({
  initial,
  me,
}: {
  initial: BoardTask[];
  me: { id: string; name: string };
}) {
  const [tasks, setTasks] = useState(initial);
  const [overCol, setOverCol] = useState<string | null>(null);
  const [addingCol, setAddingCol] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const { toast } = useToast();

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
    <div className="board-scroll -mx-1 flex items-start gap-5 overflow-x-auto px-1 pb-4">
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
            className="w-[19rem] shrink-0"
          >
            <header className="flex items-center gap-2 px-1 pb-2.5">
              <h3 className="text-sm font-semibold">{col.label}</h3>
              <span className="rounded-md bg-black/[0.06] px-1.5 py-0.5 font-mono text-[10px] font-medium text-ink-2">
                {cards.length}
              </span>
              <span className="flex-1" />
              <button
                type="button"
                aria-label={`Add a card to ${col.label}`}
                onClick={() => setAddingCol(col.value)}
                className="rounded-md p-1 text-ink-3 transition hover:bg-black/[0.05] hover:text-ink"
              >
                <Plus size={15} />
              </button>
            </header>

            <div
              className={cn(
                "board-scroll -m-1 flex max-h-[calc(100dvh-320px)] min-h-[70px] flex-col gap-2.5 overflow-y-auto rounded-xl p-1 transition",
                isOver && "bg-accent-soft/60 ring-1 ring-accent/50",
              )}
            >
              {cards.map((t) => (
                <BoardCard key={t.id} task={t} />
              ))}
            </div>

            <QuickAdd
              status={col.value}
              me={me}
              open={addingCol === col.value}
              onOpenChange={(o) => setAddingCol(o ? col.value : null)}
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
  const done = task.status === "COMPLETED";
  const pending = task.id.startsWith("tmp-");
  const overdue = !done && task.dueAt ? new Date(task.dueAt) < new Date() : false;

  return (
    <div
      draggable={!pending}
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", task.id);
        e.dataTransfer.effectAllowed = "move";
      }}
      className={cn(
        "group cursor-grab rounded-xl border border-black/[0.07] bg-white p-3.5 shadow-[0_2px_10px_-6px_rgba(14,14,16,0.25)] transition hover:shadow-[0_10px_24px_-12px_rgba(14,14,16,0.3)] active:cursor-grabbing",
        pending && "opacity-60",
      )}
    >
      <div className="flex items-center gap-2">
        <span
          className="inline-flex max-w-[11rem] items-center gap-1.5 truncate rounded-md bg-black/[0.04] px-2 py-0.5 text-[11px] font-medium text-ink-2"
          title={task.client?.name ?? "Internal"}
        >
          <span
            aria-hidden
            className={cn("h-1.5 w-1.5 rounded-full", PRIORITY_DOT[task.priority] ?? "bg-line-strong")}
          />
          <span className="truncate">{task.client?.name ?? "Internal"}</span>
        </span>
        <span className="flex-1" />
        <Avatar name={task.assignee.name} className="h-6 w-6 text-[9px]" />
      </div>

      <Link
        href={`/tasks/${task.id}`}
        draggable={false}
        onClick={(e) => pending && e.preventDefault()}
        className={cn(
          "mt-2 block text-sm font-medium leading-snug hover:underline",
          done && "text-ink-3 line-through",
        )}
      >
        {task.title}
      </Link>

      {(task.dueAt || task.comments > 0) && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {task.dueAt && (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px]",
                overdue
                  ? "border-danger/30 bg-danger-soft font-medium text-danger"
                  : "border-black/[0.07] bg-black/[0.02] text-ink-2",
              )}
            >
              <Calendar size={11} /> {shortDate(task.dueAt)}
            </span>
          )}
          {task.comments > 0 && (
            <span className="inline-flex items-center gap-1 rounded-md border border-black/[0.07] bg-black/[0.02] px-1.5 py-0.5 text-[11px] text-ink-2">
              <MessageSquare size={11} /> {task.comments}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function QuickAdd({
  status,
  me,
  open,
  onOpenChange,
  onOptimistic,
  onRollback,
}: {
  status: string;
  me: { id: string; name: string };
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onOptimistic: (card: BoardTask) => void;
  onRollback: (tmpId: string) => void;
}) {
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
      comments: 0,
    });
    setTitle("");
    startTransition(async () => {
      const res = await quickAddTask(status, clean);
      if (res.ok) router.refresh();
      else {
        onRollback(tmpId);
        toast(res.error ?? "Couldn't add the card.", "danger");
      }
    });
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => onOpenChange(true)}
        className="mt-2 flex w-full items-center gap-1.5 rounded-lg px-2.5 py-2 text-left text-[13px] text-ink-3 transition hover:bg-black/[0.04] hover:text-ink"
      >
        <Plus size={14} /> Add a card
      </button>
    );
  }

  return (
    <div className="mt-2">
      <textarea
        ref={inputRef}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            submit();
          }
          if (e.key === "Escape") onOpenChange(false);
        }}
        rows={2}
        placeholder="Card title… (Enter to add)"
        className="w-full resize-none rounded-xl border border-black/[0.09] bg-white p-3 text-sm text-ink shadow-sm outline-none placeholder:text-ink-3 focus:border-accent"
      />
      <div className="mt-1.5 flex items-center gap-1.5">
        <Button size="sm" onClick={submit}>
          Add card
        </Button>
        <button
          type="button"
          aria-label="Close"
          onClick={() => onOpenChange(false)}
          className="rounded-md p-1.5 text-ink-3 transition hover:bg-black/[0.05] hover:text-ink"
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
}
