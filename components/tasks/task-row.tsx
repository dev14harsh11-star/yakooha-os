"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { updateTaskStatus } from "@/lib/actions/tasks";
import { Badge, Avatar, Select } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { TASK_STATUSES, TASK_PRIORITIES, toneFor, labelFor } from "@/lib/constants";
import { dueLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

export type TaskRowData = {
  id: string;
  title: string;
  status: string;
  priority: string;
  dueAt: string | null;
  assigneeName: string;
  clientName?: string | null;
  clientId?: string | null;
};

export function StatusSelect({
  taskId,
  status,
  size = "md",
}: {
  taskId: string;
  status: string;
  size?: "sm" | "md";
}) {
  const [value, setValue] = useState(status);
  const [pending, startTransition] = useTransition();
  const { toast } = useToast();

  return (
    <Select
      aria-label="Task status"
      value={value}
      disabled={pending}
      onChange={(e) => {
        const next = e.target.value;
        const prev = value;
        setValue(next); // optimistic
        startTransition(async () => {
          const res = await updateTaskStatus(taskId, next);
          if (!res.ok) {
            setValue(prev);
            toast(res.error ?? "Couldn't update the task.", "danger");
          } else {
            toast(res.message ?? "Task updated");
          }
        });
      }}
      className={cn("w-36", size === "sm" && "h-8 text-[13px]", pending && "opacity-60")}
    >
      {TASK_STATUSES.map((s) => (
        <option key={s.value} value={s.value}>
          {s.label}
        </option>
      ))}
    </Select>
  );
}

export function TaskRow({
  task,
  showAssignee = true,
  showClient = true,
}: {
  task: TaskRowData;
  showAssignee?: boolean;
  showClient?: boolean;
}) {
  const done = task.status === "COMPLETED" || task.status === "CANCELLED";
  const due = dueLabel(task.dueAt);

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b hairline py-3">
      <Badge tone={toneFor(TASK_PRIORITIES, task.priority)}>
        {labelFor(TASK_PRIORITIES, task.priority)}
      </Badge>
      <Link
        href={`/tasks/${task.id}`}
        className={cn(
          "min-w-0 flex-1 basis-48 truncate text-sm font-medium hover:underline",
          done && "text-ink-3 line-through decoration-line-strong",
        )}
      >
        {task.title}
      </Link>
      {showClient && task.clientName ? (
        <span className="hidden text-xs text-ink-3 lg:inline">{task.clientName}</span>
      ) : null}
      {!done && task.dueAt ? (
        <Badge tone={due.tone === "neutral" ? "neutral" : due.tone}>{due.label}</Badge>
      ) : null}
      {showAssignee && <Avatar name={task.assigneeName} />}
      <StatusSelect taskId={task.id} status={task.status} size="sm" />
    </div>
  );
}
