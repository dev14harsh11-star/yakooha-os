import * as React from "react";
import { cn } from "@/lib/utils";
import type { Tone } from "@/lib/constants";

/* ── Button ─────────────────────────────────────────────────────────── */

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md";
};

export function Button({ className, variant = "primary", size = "md", ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded font-medium transition",
        "disabled:cursor-not-allowed disabled:opacity-50",
        size === "sm" ? "h-8 px-3 text-[13px]" : "h-9 px-4 text-sm",
        variant === "primary" && "bg-ink text-paper hover:bg-black",
        variant === "secondary" &&
          "border border-line-strong bg-surface text-ink hover:border-ink",
        variant === "ghost" && "text-ink-2 hover:bg-line/60 hover:text-ink",
        variant === "danger" && "border border-danger/30 bg-surface text-danger hover:bg-danger-soft",
        className,
      )}
      {...props}
    />
  );
}

/* ── Form controls ──────────────────────────────────────────────────── */

const fieldBase =
  "w-full rounded border border-line-strong bg-surface px-3 text-sm text-ink placeholder:text-ink-3 transition focus:border-ink";

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(fieldBase, "h-9", className)} {...props} />;
}

export function Textarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(fieldBase, "min-h-20 py-2", className)} {...props} />;
}

export function Select({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(fieldBase, "h-9 appearance-none pr-8", className)} {...props}>
      {children}
    </select>
  );
}

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn("block text-[13px] font-medium text-ink-2", className)}
      {...props}
    />
  );
}

export function Checkbox({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      type="checkbox"
      className={cn("h-4 w-4 rounded-sm border-line-strong accent-[#1A1915]", className)}
      {...props}
    />
  );
}

/* ── Badge ──────────────────────────────────────────────────────────── */

const toneClasses: Record<Tone, string> = {
  neutral: "border-line text-ink-2 bg-surface",
  ink: "border-line-strong text-ink bg-surface",
  accent: "border-accent/20 text-accent bg-accent-soft",
  ok: "border-ok/20 text-ok bg-ok-soft",
  warn: "border-warn/25 text-warn bg-warn-soft",
  danger: "border-danger/25 text-danger bg-danger-soft",
};

export function Badge({
  tone = "neutral",
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider",
        toneClasses[tone],
        className,
      )}
      {...props}
    />
  );
}

/* ── Misc ───────────────────────────────────────────────────────────── */

export function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="rounded border border-line-strong bg-surface px-1.5 py-0.5 font-mono text-[10px] text-ink-2">
      {children}
    </kbd>
  );
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  return (
    <span
      className={cn(
        "inline-flex h-7 w-7 items-center justify-center rounded-full border border-line-strong bg-surface font-mono text-[10px] text-ink",
        className,
      )}
      title={name}
    >
      {initials}
    </span>
  );
}
