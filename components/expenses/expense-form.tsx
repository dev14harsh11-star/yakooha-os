"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { createExpense } from "@/lib/actions/finance";
import { Dialog } from "@/components/ui/dialog";
import { Button, Input, Label, Select, Textarea } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { useNewParam } from "@/components/ui/use-new-param";
import { initialActionState } from "@/lib/types";
import { EXPENSE_CATEGORIES, PAYMENT_METHODS } from "@/lib/constants";
import type { Option, ProjectOption } from "@/components/tasks/task-form";

export function ExpenseCreateButton({
  clients,
  projects,
  today,
}: {
  clients: Option[];
  projects: ProjectOption[];
  today: string;
}) {
  const { open, openDialog, close } = useNewParam();
  const [state, formAction, pending] = useActionState(createExpense, initialActionState);
  const [clientId, setClientId] = useState("");
  const { toast } = useToast();

  const clientProjects = useMemo(
    () => projects.filter((p) => !clientId || p.clientId === clientId),
    [projects, clientId],
  );

  useEffect(() => {
    if (state.ok) {
      toast(state.message ?? "Expense logged");
      close();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.ok]);

  return (
    <>
      <Button size="sm" onClick={openDialog}>
        <Plus size={14} /> Log expense
      </Button>
      <Dialog open={open} onClose={close} title="Log expense">
        <form action={formAction} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="e-amount">Amount (₹)</Label>
              <Input id="e-amount" name="amount" type="number" min="1" step="0.01" required className="tabular" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="e-date">Date</Label>
              <Input id="e-date" name="date" type="date" defaultValue={today} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="e-category">Category</Label>
              <Select id="e-category" name="category" required defaultValue="SOFTWARE">
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="e-method">Paid via</Label>
              <Select id="e-method" name="method" defaultValue="UPI">
                {PAYMENT_METHODS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="e-client">Client (optional)</Label>
              <Select
                id="e-client"
                name="clientId"
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
              >
                <option value="">Company expense</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="e-project">Project (optional)</Label>
              <Select id="e-project" name="projectId" defaultValue="">
                <option value="">None</option>
                {clientProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="e-desc">Description</Label>
            <Input id="e-desc" name="description" required placeholder="Figma annual · AWS bill · Client dinner…" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="e-notes">Notes</Label>
            <Textarea id="e-notes" name="notes" placeholder="Anything worth remembering." />
          </div>
          {state.error && <p className="text-sm text-danger">{state.error}</p>}
          <div className="flex justify-end gap-2 border-t hairline pt-4">
            <Button type="button" variant="ghost" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Logging…" : "Log expense"}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
