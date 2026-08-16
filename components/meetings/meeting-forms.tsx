"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { Plus, ArrowRight, X } from "lucide-react";
import { createMeeting, saveMinutes, convertActionItem } from "@/lib/actions/meetings";
import { Dialog } from "@/components/ui/dialog";
import { Button, Checkbox, Input, Label, Select, Textarea } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { useNewParam } from "@/components/ui/use-new-param";
import { initialActionState } from "@/lib/types";
import { MEETING_TYPES } from "@/lib/constants";
import type { Option, ProjectOption } from "@/components/tasks/task-form";

/* ── Schedule meeting ───────────────────────────────────────────────── */

export function MeetingCreateButton({
  users,
  clients,
  projects,
}: {
  users: Option[];
  clients: Option[];
  projects: ProjectOption[];
}) {
  const { open, openDialog, close } = useNewParam();
  const [state, formAction, pending] = useActionState(createMeeting, initialActionState);
  const [clientId, setClientId] = useState("");
  const { toast } = useToast();

  useEffect(() => {
    if (state.ok) {
      toast(state.message ?? "Meeting scheduled");
      close();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.ok]);

  const clientProjects = projects.filter((p) => !clientId || p.clientId === clientId);

  return (
    <>
      <Button size="sm" onClick={openDialog}>
        <Plus size={14} /> Schedule meeting
      </Button>
      <Dialog open={open} onClose={close} title="Schedule meeting" wide>
        <form action={formAction} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="me-title">Title</Label>
              <Input id="me-title" name="title" required placeholder="Weekly sync · Kickoff · Review…" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="me-type">Type</Label>
              <Select id="me-type" name="type" defaultValue="INTERNAL">
                {MEETING_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="me-client">Client</Label>
              <Select
                id="me-client"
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
              <Label htmlFor="me-project">Project</Label>
              <Select id="me-project" name="projectId" defaultValue="">
                <option value="">None</option>
                {clientProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="me-location">Location / link</Label>
              <Input id="me-location" name="location" placeholder="Google Meet · Office…" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="me-date">Date</Label>
              <Input id="me-date" name="date" type="date" required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="me-start">Start</Label>
                <Input id="me-start" name="startTime" type="time" required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="me-end">End</Label>
                <Input id="me-end" name="endTime" type="time" />
              </div>
            </div>
          </div>
          <fieldset className="space-y-1.5">
            <Label>Participants</Label>
            <div className="flex flex-wrap gap-x-4 gap-y-2 pt-1">
              {users.map((u) => (
                <label key={u.id} className="flex items-center gap-2 text-sm">
                  <Checkbox name="participants" value={u.id} defaultChecked /> {u.name}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="space-y-1.5">
            <Label htmlFor="me-agenda">Agenda</Label>
            <Textarea id="me-agenda" name="agenda" placeholder="What are we covering?" />
          </div>
          {state.error && <p className="text-sm text-danger">{state.error}</p>}
          <div className="flex justify-end gap-2 border-t hairline pt-4">
            <Button type="button" variant="ghost" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Scheduling…" : "Schedule"}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}

/* ── Minutes of meeting (§17) ───────────────────────────────────────── */

type ItemDraft = { description: string; ownerId: string; dueDate: string };

export function MinutesForm({
  meetingId,
  users,
  defaultDiscussion,
  defaultDecisions,
  hasMinutes,
}: {
  meetingId: string;
  users: Option[];
  defaultDiscussion?: string;
  defaultDecisions?: string;
  hasMinutes: boolean;
}) {
  const [state, formAction, pending] = useActionState(saveMinutes, initialActionState);
  const [items, setItems] = useState<ItemDraft[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    if (state.ok) {
      toast(state.message ?? "Minutes saved");
      setItems([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.ok]);

  const payload = items
    .filter((i) => i.description.trim().length > 0)
    .map((i) => ({
      description: i.description.trim(),
      ownerId: i.ownerId || null,
      dueDate: i.dueDate || null,
    }));

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="meetingId" value={meetingId} />
      <input type="hidden" name="actionItems" value={JSON.stringify(payload)} />
      <div className="space-y-1.5">
        <Label htmlFor="mi-discussion">Discussion</Label>
        <Textarea
          id="mi-discussion"
          name="discussion"
          required
          defaultValue={defaultDiscussion}
          placeholder="What was discussed, in brief."
          className="min-h-28"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="mi-decisions">Decisions</Label>
        <Textarea
          id="mi-decisions"
          name="decisions"
          defaultValue={defaultDecisions}
          placeholder="Calls that were made."
        />
      </div>

      <fieldset className="space-y-2">
        <Label>{hasMinutes ? "Add action items" : "Action items"}</Label>
        {items.map((item, i) => (
          <div key={i} className="flex flex-wrap items-center gap-2">
            <Input
              value={item.description}
              onChange={(e) =>
                setItems((xs) => xs.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)))
              }
              placeholder="What needs to happen"
              className="min-w-0 flex-1 basis-52"
            />
            <Select
              value={item.ownerId}
              aria-label="Owner"
              onChange={(e) =>
                setItems((xs) => xs.map((x, j) => (j === i ? { ...x, ownerId: e.target.value } : x)))
              }
              className="w-32"
            >
              <option value="">Unassigned</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name.split(" ")[0]}
                </option>
              ))}
            </Select>
            <Input
              type="date"
              aria-label="Due date"
              value={item.dueDate}
              onChange={(e) =>
                setItems((xs) => xs.map((x, j) => (j === i ? { ...x, dueDate: e.target.value } : x)))
              }
              className="w-36"
            />
            <button
              type="button"
              aria-label="Remove item"
              className="p-1 text-ink-3 hover:text-danger"
              onClick={() => setItems((xs) => xs.filter((_, j) => j !== i))}
            >
              <X size={14} />
            </button>
          </div>
        ))}
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => setItems((xs) => [...xs, { description: "", ownerId: "", dueDate: "" }])}
        >
          <Plus size={13} /> Action item
        </Button>
      </fieldset>

      {state.error && <p className="text-sm text-danger">{state.error}</p>}
      <Button size="sm" disabled={pending}>
        {pending ? "Saving…" : hasMinutes ? "Update minutes" : "Save minutes"}
      </Button>
    </form>
  );
}

/* ── MOM → Task (§17) ───────────────────────────────────────────────── */

export function ConvertActionItemButton({ itemId }: { itemId: string }) {
  const [pending, startTransition] = useTransition();
  const { toast } = useToast();

  return (
    <Button
      size="sm"
      variant="secondary"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const res = await convertActionItem(itemId);
          toast(res.ok ? res.message ?? "Converted" : res.error ?? "Failed", res.ok ? "default" : "danger");
        })
      }
    >
      {pending ? "Converting…" : "Convert to task"} <ArrowRight size={13} />
    </Button>
  );
}
