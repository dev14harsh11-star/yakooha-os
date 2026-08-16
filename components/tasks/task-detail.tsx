"use client";

import { useActionState, useEffect, useRef, useTransition } from "react";
import { addComment, addReminder, updateTaskMeta, deleteTask } from "@/lib/actions/tasks";
import { Button, Checkbox, Input, Label, Select, Textarea } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { initialActionState } from "@/lib/types";
import { TASK_PRIORITIES, EXTERNAL_CHANNELS } from "@/lib/constants";
import type { Option } from "@/components/tasks/task-form";
import { Trash2 } from "lucide-react";

export function CommentForm({ taskId }: { taskId: string }) {
  const [state, formAction, pending] = useActionState(addComment, initialActionState);
  const formRef = useRef<HTMLFormElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
      toast("Comment added");
    }
  }, [state, toast]);

  return (
    <form ref={formRef} action={formAction} className="space-y-2">
      <input type="hidden" name="taskId" value={taskId} />
      <Textarea name="body" placeholder="Add a comment…" required />
      {state.error && <p className="text-sm text-danger">{state.error}</p>}
      <div className="flex justify-end">
        <Button size="sm" variant="secondary" disabled={pending}>
          {pending ? "Posting…" : "Comment"}
        </Button>
      </div>
    </form>
  );
}

export function ReminderForm({ taskId }: { taskId: string }) {
  const [state, formAction, pending] = useActionState(addReminder, initialActionState);
  const formRef = useRef<HTMLFormElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
      toast(state.message ?? "Reminder set");
    }
  }, [state, toast]);

  return (
    <form ref={formRef} action={formAction} className="space-y-3">
      <input type="hidden" name="taskId" value={taskId} />
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="r-date">Date</Label>
          <Input id="r-date" name="date" type="date" required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="r-time">Time</Label>
          <Input id="r-time" name="time" type="time" required />
        </div>
      </div>
      <fieldset className="space-y-1.5">
        <Label>Channels</Label>
        <div className="flex flex-wrap gap-x-4 gap-y-2 pt-1">
          <label className="flex items-center gap-2 text-sm">
            <Checkbox name="channels" value="IN_APP" defaultChecked /> In-app
          </label>
          {EXTERNAL_CHANNELS.map((c) => (
            <label key={c.value} className="flex items-center gap-2 text-sm">
              <Checkbox name="channels" value={c.value} /> {c.label}
            </label>
          ))}
        </div>
      </fieldset>
      {state.error && <p className="text-sm text-danger">{state.error}</p>}
      <Button size="sm" variant="secondary" disabled={pending}>
        {pending ? "Setting…" : "Set reminder"}
      </Button>
    </form>
  );
}

export function TaskMetaForm({
  taskId,
  users,
  defaults,
}: {
  taskId: string;
  users: Option[];
  defaults: { assigneeId: string; priority: string; dueDate: string; dueTime: string };
}) {
  const [state, formAction, pending] = useActionState(updateTaskMeta, initialActionState);
  const { toast } = useToast();

  useEffect(() => {
    if (state.ok) toast(state.message ?? "Task updated");
    if (state.error) toast(state.error, "danger");
  }, [state, toast]);

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="taskId" value={taskId} />
      <div className="space-y-1.5">
        <Label htmlFor="m-assignee">Assignee</Label>
        <Select id="m-assignee" name="assigneeId" defaultValue={defaults.assigneeId}>
          {users.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="m-priority">Priority</Label>
        <Select id="m-priority" name="priority" defaultValue={defaults.priority}>
          {TASK_PRIORITIES.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </Select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="m-date">Due date</Label>
          <Input id="m-date" name="dueDate" type="date" defaultValue={defaults.dueDate} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="m-time">Due time</Label>
          <Input id="m-time" name="dueTime" type="time" defaultValue={defaults.dueTime} />
        </div>
      </div>
      <Button size="sm" variant="secondary" disabled={pending}>
        {pending ? "Saving…" : "Save details"}
      </Button>
    </form>
  );
}

export function DeleteTaskButton({ taskId }: { taskId: string }) {
  const [pending, startTransition] = useTransition();
  const { toast } = useToast();

  return (
    <Button
      size="sm"
      variant="danger"
      disabled={pending}
      onClick={() => {
        if (!window.confirm("Delete this task? This can't be undone.")) return;
        startTransition(async () => {
          const res = await deleteTask(taskId);
          if (res && !res.ok) toast(res.error ?? "Couldn't delete task.", "danger");
        });
      }}
    >
      <Trash2 size={13} /> Delete
    </Button>
  );
}
