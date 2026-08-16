"use client";

import { useState, useTransition } from "react";
import { updateProjectStatus, updateProjectProgress } from "@/lib/actions/projects";
import { Select } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { PROJECT_STATUSES } from "@/lib/constants";

export function ProjectStatusSelect({ projectId, status }: { projectId: string; status: string }) {
  const [value, setValue] = useState(status);
  const [pending, startTransition] = useTransition();
  const { toast } = useToast();

  return (
    <Select
      aria-label="Project status"
      value={value}
      disabled={pending}
      className="h-8 w-36 text-[13px]"
      onChange={(e) => {
        const next = e.target.value;
        const prev = value;
        setValue(next);
        startTransition(async () => {
          const res = await updateProjectStatus(projectId, next);
          if (!res.ok) {
            setValue(prev);
            toast(res.error ?? "Couldn't update project.", "danger");
          } else toast(res.message ?? "Project updated");
        });
      }}
    >
      {PROJECT_STATUSES.map((s) => (
        <option key={s.value} value={s.value}>
          {s.label}
        </option>
      ))}
    </Select>
  );
}

export function ProgressControl({ projectId, progress }: { projectId: string; progress: number }) {
  const [value, setValue] = useState(progress);
  const [pending, startTransition] = useTransition();
  const { toast } = useToast();

  const save = (v: number) =>
    startTransition(async () => {
      const res = await updateProjectProgress(projectId, v);
      if (res.ok) toast(res.message ?? "Progress saved");
      else toast(res.error ?? "Couldn't save progress.", "danger");
    });

  return (
    <div className="flex items-center gap-3">
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={value}
        aria-label="Project progress"
        disabled={pending}
        onChange={(e) => setValue(Number(e.target.value))}
        onMouseUp={() => save(value)}
        onTouchEnd={() => save(value)}
        onKeyUp={(e) => (e.key === "ArrowLeft" || e.key === "ArrowRight") && save(value)}
        className="h-1 w-40 cursor-pointer appearance-none bg-line accent-[#2D2AF0]"
      />
      <span className="tabular font-mono text-xs text-ink-2">{value}%</span>
    </div>
  );
}
