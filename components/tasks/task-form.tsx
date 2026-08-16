"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { createTask } from "@/lib/actions/tasks";
import { Dialog } from "@/components/ui/dialog";
import { Button, Input, Label, Select, Textarea } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { useNewParam } from "@/components/ui/use-new-param";
import { initialActionState } from "@/lib/types";
import { TASK_PRIORITIES } from "@/lib/constants";

export type Option = { id: string; name: string };
export type ProjectOption = Option & { clientId: string };

export function TaskCreateButton({
  users,
  clients,
  projects,
  defaultAssigneeId,
  defaultClientId,
  defaultProjectId,
  label = "New task",
}: {
  users: Option[];
  clients: Option[];
  projects: ProjectOption[];
  defaultAssigneeId: string;
  defaultClientId?: string;
  defaultProjectId?: string;
  label?: string;
}) {
  const { open, openDialog, close } = useNewParam();

  return (
    <>
      <Button size="sm" onClick={openDialog}>
        <Plus size={14} /> {label}
      </Button>
      <Dialog open={open} onClose={close} title="New task">
        <TaskForm
          users={users}
          clients={clients}
          projects={projects}
          defaultAssigneeId={defaultAssigneeId}
          defaultClientId={defaultClientId}
          defaultProjectId={defaultProjectId}
          onDone={close}
        />
      </Dialog>
    </>
  );
}

export function TaskForm({
  users,
  clients,
  projects,
  defaultAssigneeId,
  defaultClientId,
  defaultProjectId,
  onDone,
}: {
  users: Option[];
  clients: Option[];
  projects: ProjectOption[];
  defaultAssigneeId: string;
  defaultClientId?: string;
  defaultProjectId?: string;
  onDone: () => void;
}) {
  const [state, formAction, pending] = useActionState(createTask, initialActionState);
  const [clientId, setClientId] = useState(defaultClientId ?? "");
  const { toast } = useToast();

  const clientProjects = useMemo(
    () => projects.filter((p) => !clientId || p.clientId === clientId),
    [projects, clientId],
  );

  useEffect(() => {
    if (state.ok) {
      toast(state.message ?? "Task created");
      onDone();
    }
  }, [state, toast, onDone]);

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="t-title">Title</Label>
        <Input id="t-title" name="title" required maxLength={200} placeholder="What needs doing?" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="t-desc">Description</Label>
        <Textarea id="t-desc" name="description" placeholder="Context, links, acceptance criteria…" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="t-assignee">Assignee</Label>
          <Select id="t-assignee" name="assigneeId" defaultValue={defaultAssigneeId} required>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="t-priority">Priority</Label>
          <Select id="t-priority" name="priority" defaultValue="MEDIUM">
            {TASK_PRIORITIES.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="t-client">Client</Label>
          <Select
            id="t-client"
            name="clientId"
            value={clientId}
            onChange={(e) => setClientId(e.target.value)}
          >
            <option value="">Internal</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="t-project">Project</Label>
          <Select id="t-project" name="projectId" defaultValue={defaultProjectId ?? ""}>
            <option value="">None</option>
            {clientProjects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="t-date">Due date</Label>
          <Input id="t-date" name="dueDate" type="date" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="t-time">Due time</Label>
          <Input id="t-time" name="dueTime" type="time" />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="t-tags">Tags</Label>
        <Input id="t-tags" name="tags" placeholder="seo, launch, retainer (comma-separated)" />
      </div>
      {state.error && <p className="text-sm text-danger">{state.error}</p>}
      <div className="flex justify-end gap-2 border-t hairline pt-4">
        <Button type="button" variant="ghost" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Creating…" : "Create task"}
        </Button>
      </div>
    </form>
  );
}
