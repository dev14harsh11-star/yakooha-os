"use client";

import { useActionState, useEffect } from "react";
import { Plus } from "lucide-react";
import { createClient } from "@/lib/actions/clients";
import { Dialog } from "@/components/ui/dialog";
import { Button, Input, Label, Select, Textarea } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { useNewParam } from "@/components/ui/use-new-param";
import { initialActionState } from "@/lib/types";
import { CLIENT_STATUSES } from "@/lib/constants";
import type { Option } from "@/components/tasks/task-form";

export function ClientCreateButton({ users, defaultOwnerId }: { users: Option[]; defaultOwnerId: string }) {
  const { open, openDialog, close } = useNewParam();
  const [state, formAction, pending] = useActionState(createClient, initialActionState);
  const { toast } = useToast();

  useEffect(() => {
    if (state.ok) {
      toast(state.message ?? "Client added");
      close();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.ok]);

  return (
    <>
      <Button size="sm" onClick={openDialog}>
        <Plus size={14} /> Add client
      </Button>
      <Dialog open={open} onClose={close} title="Add client" wide>
        <form action={formAction} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="c-name">Company</Label>
              <Input id="c-name" name="name" required placeholder="Acme Studios Pvt. Ltd." />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="c-industry">Industry</Label>
              <Input id="c-industry" name="industry" placeholder="D2C · Fintech · Realty…" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="c-status">Status</Label>
              <Select id="c-status" name="status" defaultValue="ACTIVE">
                {CLIENT_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="c-owner">Owner</Label>
              <Select id="c-owner" name="ownerId" defaultValue={defaultOwnerId} required>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="c-contact">Contact person</Label>
              <Input id="c-contact" name="contactName" placeholder="Point of contact" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="c-email">Contact email</Label>
              <Input id="c-email" name="contactEmail" type="email" placeholder="billing@client.com" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="c-phone">Contact phone</Label>
              <Input id="c-phone" name="contactPhone" placeholder="+91 98xxxxxxx" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="c-start">Start date</Label>
              <Input id="c-start" name="startDate" type="date" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="c-value">Contract value (₹)</Label>
              <Input id="c-value" name="contractValue" type="number" min="0" step="1000" className="tabular" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="c-notes">Notes</Label>
            <Textarea id="c-notes" name="notes" placeholder="Scope, retainers, context…" />
          </div>
          {state.error && <p className="text-sm text-danger">{state.error}</p>}
          <div className="flex justify-end gap-2 border-t hairline pt-4">
            <Button type="button" variant="ghost" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Adding…" : "Add client"}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
