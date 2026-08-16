"use client";

import { useState, useTransition } from "react";
import { updateClientStatus } from "@/lib/actions/clients";
import { Select } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { CLIENT_STATUSES } from "@/lib/constants";

export function ClientStatusSelect({ clientId, status }: { clientId: string; status: string }) {
  const [value, setValue] = useState(status);
  const [pending, startTransition] = useTransition();
  const { toast } = useToast();

  return (
    <Select
      aria-label="Client status"
      value={value}
      disabled={pending}
      className="h-8 w-32 text-[13px]"
      onChange={(e) => {
        const next = e.target.value;
        const prev = value;
        setValue(next);
        startTransition(async () => {
          const res = await updateClientStatus(clientId, next);
          if (!res.ok) {
            setValue(prev);
            toast(res.error ?? "Couldn't update client.", "danger");
          } else toast(res.message ?? "Client updated");
        });
      }}
    >
      {CLIENT_STATUSES.map((s) => (
        <option key={s.value} value={s.value}>
          {s.label}
        </option>
      ))}
    </Select>
  );
}
