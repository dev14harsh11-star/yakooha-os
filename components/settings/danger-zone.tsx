"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { clearDemoData } from "@/lib/actions/admin";
import { Button } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";

export function ClearDataButton() {
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const { toast } = useToast();

  return (
    <Button
      variant="danger"
      size="sm"
      disabled={pending}
      onClick={() => {
        const sure = window.confirm(
          "This permanently deletes ALL clients, projects, tasks, meetings, invoices, payments, expenses, notes, notifications and activity.\n\nThe three partner accounts and passwords are kept.\n\nContinue?",
        );
        if (!sure) return;
        startTransition(async () => {
          const res = await clearDemoData();
          if (res.ok) {
            toast(res.message ?? "Workspace cleared");
            router.push("/overview");
            router.refresh();
          } else {
            toast(res.error ?? "Couldn't clear data.", "danger");
          }
        });
      }}
    >
      {pending ? "Clearing…" : "Clear all workspace data"}
    </Button>
  );
}
