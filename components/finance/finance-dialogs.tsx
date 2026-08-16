"use client";

import { useActionState, useEffect, useMemo, useState, useTransition } from "react";
import { Plus, Send, IndianRupee } from "lucide-react";
import { createInvoice, recordPayment, sendPaymentReminder, setInvoiceStatus } from "@/lib/actions/finance";
import { Dialog } from "@/components/ui/dialog";
import { Button, Checkbox, Input, Label, Select, Textarea } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { useNewParam } from "@/components/ui/use-new-param";
import { initialActionState } from "@/lib/types";
import { EXTERNAL_CHANNELS, PAYMENT_METHODS } from "@/lib/constants";
import { inr } from "@/lib/format";
import type { Option, ProjectOption } from "@/components/tasks/task-form";

/* ── New invoice ────────────────────────────────────────────────────── */

export function NewInvoiceButton({
  clients,
  projects,
  defaultClientId,
  suggestedNumber,
  today,
}: {
  clients: Option[];
  projects: ProjectOption[];
  defaultClientId?: string;
  suggestedNumber: string;
  today: string;
}) {
  const { open, openDialog, close } = useNewParam();
  const [state, formAction, pending] = useActionState(createInvoice, initialActionState);
  const [clientId, setClientId] = useState(defaultClientId ?? clients[0]?.id ?? "");
  const { toast } = useToast();

  const clientProjects = useMemo(
    () => projects.filter((p) => p.clientId === clientId),
    [projects, clientId],
  );

  useEffect(() => {
    if (state.ok) {
      toast(state.message ?? "Invoice created");
      close();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.ok]);

  return (
    <>
      <Button size="sm" onClick={openDialog}>
        <Plus size={14} /> New invoice
      </Button>
      <Dialog open={open} onClose={close} title="New invoice">
        <form action={formAction} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="i-client">Client</Label>
              <Select
                id="i-client"
                name="clientId"
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                required
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="i-project">Project</Label>
              <Select id="i-project" name="projectId" defaultValue="">
                <option value="">None</option>
                {clientProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="i-number">Invoice number</Label>
              <Input id="i-number" name="number" defaultValue={suggestedNumber} required className="font-mono" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="i-amount">Amount (₹)</Label>
              <Input id="i-amount" name="amount" type="number" min="1" step="0.01" required className="tabular" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="i-issue">Issue date</Label>
              <Input id="i-issue" name="issueDate" type="date" defaultValue={today} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="i-due">Due date</Label>
              <Input id="i-due" name="dueDate" type="date" required />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="i-status">Status</Label>
            <Select id="i-status" name="status" defaultValue="SENT">
              <option value="SENT">Sent</option>
              <option value="DRAFT">Draft</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="i-notes">Notes</Label>
            <Textarea id="i-notes" name="notes" placeholder="Scope covered, PO reference…" />
          </div>
          {state.error && <p className="text-sm text-danger">{state.error}</p>}
          <div className="flex justify-end gap-2 border-t hairline pt-4">
            <Button type="button" variant="ghost" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Creating…" : "Create invoice"}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}

/* ── Record payment ─────────────────────────────────────────────────── */

export function RecordPaymentButton({
  invoice,
  today,
}: {
  invoice: { id: string; number: string; outstanding: number };
  today: string;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(recordPayment, initialActionState);
  const { toast } = useToast();

  useEffect(() => {
    if (state.ok) {
      toast(state.message ?? "Payment recorded");
      setOpen(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.ok]);

  return (
    <>
      <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>
        <IndianRupee size={13} /> Record payment
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title={`Payment · ${invoice.number}`}>
        <form action={formAction} className="space-y-4">
          <input type="hidden" name="invoiceId" value={invoice.id} />
          <p className="text-sm text-ink-2">
            Outstanding on this invoice: <span className="tabular font-semibold text-ink">{inr(invoice.outstanding)}</span>
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="p-amount">Amount received (₹)</Label>
              <Input
                id="p-amount"
                name="amount"
                type="number"
                min="1"
                step="0.01"
                defaultValue={invoice.outstanding}
                required
                className="tabular"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-date">Paid on</Label>
              <Input id="p-date" name="paidDate" type="date" defaultValue={today} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-method">Method</Label>
              <Select id="p-method" name="method" defaultValue="BANK_TRANSFER">
                {PAYMENT_METHODS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-ref">Reference</Label>
              <Input id="p-ref" name="reference" placeholder="UTR / txn id" className="font-mono" />
            </div>
          </div>
          {state.error && <p className="text-sm text-danger">{state.error}</p>}
          <div className="flex justify-end gap-2 border-t hairline pt-4">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Recording…" : "Record payment"}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}

/* ── Send payment reminder (§14 channel picker) ─────────────────────── */

export function SendReminderButton({
  invoice,
}: {
  invoice: {
    id: string;
    number: string;
    outstanding: number;
    hasEmail: boolean;
    hasPhone: boolean;
  };
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(sendPaymentReminder, initialActionState);
  const { toast } = useToast();

  useEffect(() => {
    if (state.ok) {
      toast(state.message ?? "Reminder sent");
      setOpen(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.ok]);

  const available = (v: string) =>
    v === "EMAIL" ? invoice.hasEmail : invoice.hasPhone;

  return (
    <>
      <Button size="sm" variant="ghost" onClick={() => setOpen(true)}>
        <Send size={13} /> Remind
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title={`Payment reminder · ${invoice.number}`}>
        <form action={formAction} className="space-y-4">
          <input type="hidden" name="invoiceId" value={invoice.id} />
          <p className="text-sm text-ink-2">
            The client will be reminded that <span className="tabular font-semibold text-ink">{inr(invoice.outstanding)}</span> is outstanding.
          </p>
          <fieldset className="space-y-1.5">
            <Label>Send via</Label>
            <div className="space-y-2 pt-1">
              {EXTERNAL_CHANNELS.map((c) => {
                const ok = available(c.value);
                return (
                  <label
                    key={c.value}
                    className={`flex items-center gap-2 text-sm ${ok ? "" : "text-ink-3"}`}
                  >
                    <Checkbox name="channels" value={c.value} disabled={!ok} defaultChecked={c.value === "EMAIL" && ok} />
                    {c.label}
                    {!ok && (
                      <span className="eyebrow">
                        {c.value === "EMAIL" ? "no email on file" : "no phone on file"}
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
          </fieldset>
          <div className="space-y-1.5">
            <Label htmlFor="rm-note">Add a line (optional)</Label>
            <Textarea id="rm-note" name="note" placeholder="e.g. Happy to hop on a call if anything is blocking this." />
          </div>
          {state.error && <p className="text-sm text-danger">{state.error}</p>}
          <div className="flex justify-end gap-2 border-t hairline pt-4">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Sending…" : "Send reminder"}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}

/* ── Draft / cancel quick controls ──────────────────────────────────── */

export function InvoiceStatusButtons({ invoiceId, status }: { invoiceId: string; status: string }) {
  const [pending, startTransition] = useTransition();
  const { toast } = useToast();

  const set = (next: string) =>
    startTransition(async () => {
      const res = await setInvoiceStatus(invoiceId, next);
      toast(res.ok ? res.message ?? "Updated" : res.error ?? "Failed", res.ok ? "default" : "danger");
    });

  if (status === "DRAFT") {
    return (
      <Button size="sm" variant="secondary" disabled={pending} onClick={() => set("SENT")}>
        Mark sent
      </Button>
    );
  }
  return (
    <Button
      size="sm"
      variant="ghost"
      disabled={pending}
      onClick={() => window.confirm("Cancel this invoice?") && set("CANCELLED")}
    >
      Cancel
    </Button>
  );
}
