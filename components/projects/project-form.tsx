"use client";

import { useActionState, useEffect } from "react";
import { Plus } from "lucide-react";
import { createProject } from "@/lib/actions/projects";
import { Dialog } from "@/components/ui/dialog";
import { Button, Input, Label, Select, Textarea } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { useNewParam } from "@/components/ui/use-new-param";
import { initialActionState } from "@/lib/types";
import { PROJECT_STATUSES } from "@/lib/constants";
import type { Option } from "@/components/tasks/task-form";

export function ProjectCreateButton({
  users,
  clients,
  defaultOwnerId,
}: {
  users: Option[];
  clients: Option[];
  defaultOwnerId: string;
}) {
  const { open, openDialog, close } = useNewParam();
  const [state, formAction, pending] = useActionState(createProject, initialActionState);
  const { toast } = useToast();

  useEffect(() => {
    if (state.ok) {
      toast(state.message ?? "Project created");
      close();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.ok]);

  return (
    <>
      <Button size="sm" onClick={openDialog}>
        <Plus size={14} /> New project
      </Button>
      <Dialog open={open} onClose={close} title="New project" wide>
        <form action={formAction} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="pr-name">Name</Label>
              <Input id="pr-name" name="name" required placeholder="Website revamp · SEO retainer…" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pr-client">Client</Label>
              <Select id="pr-client" name="clientId" required defaultValue={clients[0]?.id}>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pr-owner">Owner</Label>
              <Select id="pr-owner" name="ownerId" defaultValue={defaultOwnerId} required>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pr-status">Status</Label>
              <Select id="pr-status" name="status" defaultValue="PLANNING">
                {PROJECT_STATUSES.filter((s) => s.value !== "ARCHIVED").map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pr-budget">Budget (₹)</Label>
              <Input id="pr-budget" name="budget" type="number" min="0" step="1000" className="tabular" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pr-start">Start date</Label>
              <Input id="pr-start" name="startDate" type="date" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pr-deadline">Deadline</Label>
              <Input id="pr-deadline" name="deadline" type="date" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pr-desc">Description</Label>
            <Textarea id="pr-desc" name="description" placeholder="Scope, deliverables, links…" />
          </div>
          {state.error && <p className="text-sm text-danger">{state.error}</p>}
          <div className="flex justify-end gap-2 border-t hairline pt-4">
            <Button type="button" variant="ghost" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Creating…" : "Create project"}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
