"use client";

import { useActionState, useEffect, useRef, useTransition } from "react";
import { createNote, deleteNote } from "@/lib/actions/notes";
import { Button, Input, Textarea } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { initialActionState } from "@/lib/types";
import { relTime } from "@/lib/format";
import { Trash2 } from "lucide-react";

export type NoteData = { id: string; title: string | null; body: string; createdAt: string };

export function NotePanel({ notes }: { notes: NoteData[] }) {
  const [state, formAction, pending] = useActionState(createNote, initialActionState);
  const formRef = useRef<HTMLFormElement>(null);
  const { toast } = useToast();
  const [, startTransition] = useTransition();

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
      toast(state.message ?? "Saved");
    }
  }, [state, toast]);

  return (
    <div className="space-y-4">
      <form ref={formRef} action={formAction} className="space-y-2">
        <Input name="title" placeholder="Title (optional)" maxLength={120} />
        <Textarea name="body" placeholder="Private note — only you can see this." required />
        {state.error && <p className="text-sm text-danger">{state.error}</p>}
        <Button size="sm" variant="secondary" disabled={pending}>
          {pending ? "Saving…" : "Save note"}
        </Button>
      </form>

      <ul className="space-y-3">
        {notes.map((n) => (
          <li key={n.id} className="group border-l-2 border-line-strong pl-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                {n.title && <p className="text-sm font-medium">{n.title}</p>}
                <p className="whitespace-pre-wrap text-sm text-ink-2">{n.body}</p>
                <p className="eyebrow mt-1">{relTime(n.createdAt)}</p>
              </div>
              <button
                aria-label="Delete note"
                className="p-1 text-ink-3 opacity-0 transition hover:text-danger group-hover:opacity-100"
                onClick={() =>
                  startTransition(async () => {
                    await deleteNote(n.id);
                    toast("Note deleted");
                  })
                }
              >
                <Trash2 size={14} />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
