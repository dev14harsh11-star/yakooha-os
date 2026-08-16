"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Select, Input } from "@/components/ui/primitives";

/** URL-driven filters: state lives in searchParams, data fetching stays server-side. */

export function FilterSelect({
  param,
  options,
  allLabel,
  className,
}: {
  param: string;
  options: readonly { value: string; label: string }[];
  allLabel: string;
  className?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();

  return (
    <Select
      aria-label={allLabel}
      className={className}
      value={sp.get(param) ?? ""}
      onChange={(e) => {
        const next = new URLSearchParams(sp.toString());
        if (e.target.value) next.set(param, e.target.value);
        else next.delete(param);
        router.push(`${pathname}?${next.toString()}`);
      }}
    >
      <option value="">{allLabel}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </Select>
  );
}

export function FilterSearch({ placeholder = "Search…" }: { placeholder?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();

  return (
    <form
      className="min-w-0 flex-1"
      onSubmit={(e) => {
        e.preventDefault();
        const q = new FormData(e.currentTarget).get("q");
        const next = new URLSearchParams(sp.toString());
        if (q) next.set("q", String(q));
        else next.delete("q");
        router.push(`${pathname}?${next.toString()}`);
      }}
    >
      <Input name="q" defaultValue={sp.get("q") ?? ""} placeholder={placeholder} />
    </form>
  );
}
