/** Formatting utilities — everything renders in IST (Asia/Kolkata) and INR. */
export const TZ = "Asia/Kolkata";

const inrFmt = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const inrPreciseFmt = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
});

export function inr(n: number | null | undefined, precise = false): string {
  const v = Number(n ?? 0);
  return precise ? inrPreciseFmt.format(v) : inrFmt.format(v);
}

export function fmtDate(d: Date | string | null | undefined): string {
  if (!d) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: TZ,
  }).format(new Date(d));
}

export function fmtDateTime(d: Date | string | null | undefined): string {
  if (!d) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: TZ,
  }).format(new Date(d));
}

export function fmtTime(d: Date | string | null | undefined): string {
  if (!d) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: TZ,
  }).format(new Date(d));
}

const DAY = 24 * 60 * 60 * 1000;

export function startOfTodayIST(now = new Date()): Date {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now); // YYYY-MM-DD
  return new Date(`${parts}T00:00:00+05:30`);
}

/** Human due label: "Overdue 3d", "Due today", "In 5d". */
export function dueLabel(due: Date | string | null | undefined, now = new Date()) {
  if (!due) return { label: "No due date", tone: "neutral" as const };
  const d = new Date(due);
  const t0 = startOfTodayIST(now).getTime();
  const diffDays = Math.floor((d.getTime() - t0) / DAY);
  if (diffDays < 0) return { label: `Overdue ${Math.abs(diffDays)}d`, tone: "danger" as const };
  if (diffDays === 0) return { label: "Due today", tone: "warn" as const };
  if (diffDays === 1) return { label: "Due tomorrow", tone: "warn" as const };
  if (diffDays <= 7) return { label: `In ${diffDays}d`, tone: "neutral" as const };
  return { label: fmtDate(d), tone: "neutral" as const };
}

export function relTime(d: Date | string, now = new Date()): string {
  const diff = now.getTime() - new Date(d).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.floor(h / 24);
  if (days < 30) return `${days}d ago`;
  return fmtDate(d);
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

/** Parse <input type=date> + <input type=time> as IST. */
export function parseISTDateTime(date: string, time?: string): Date {
  return new Date(`${date}T${time && time.length >= 4 ? time : "18:00"}:00+05:30`);
}

export function monthKeyIST(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit" })
    .format(d); // YYYY-MM
}

export function monthLabel(key: string): string {
  const [y, m] = key.split("-");
  return new Date(Number(y), Number(m) - 1, 1).toLocaleString("en-IN", { month: "short" }) +
    " ’" + y!.slice(2);
}

/** IST calendar date as YYYY-MM-DD (for <input type=date> defaults). */
export function istDateStr(d: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}
