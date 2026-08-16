import { monthKeyIST } from "@/lib/format";

export type InvoiceLike = {
  amount: unknown;
  dueDate: Date;
  status: string;
  payments: { amount: unknown }[];
};

export function paidSum(inv: { payments: { amount: unknown }[] }): number {
  return inv.payments.reduce((s, p) => s + Number(p.amount), 0);
}

/** Effective invoice status, derived from payments + due date. */
export function effectiveStatus(inv: InvoiceLike, now = new Date()): string {
  if (inv.status === "CANCELLED" || inv.status === "DRAFT") return inv.status;
  const paid = paidSum(inv);
  const amount = Number(inv.amount);
  if (paid >= amount && amount > 0) return "PAID";
  if (new Date(inv.dueDate).getTime() < now.getTime()) return "OVERDUE";
  if (paid > 0) return "PARTIALLY_PAID";
  return "SENT";
}

export function outstanding(inv: InvoiceLike): number {
  if (inv.status === "CANCELLED" || inv.status === "DRAFT") return 0;
  return Math.max(0, Number(inv.amount) - paidSum(inv));
}

/** Last N month buckets (IST), oldest → newest. */
export function monthBuckets(n: number, now = new Date()): string[] {
  const keys: string[] = [];
  const d = new Date(now);
  for (let i = 0; i < n; i++) {
    keys.unshift(monthKeyIST(d));
    d.setMonth(d.getMonth() - 1);
  }
  return keys;
}

export function sumByMonth(
  rows: { at: Date; amount: number }[],
  keys: string[],
): { key: string; total: number }[] {
  const map = new Map(keys.map((k) => [k, 0]));
  for (const r of rows) {
    const k = monthKeyIST(r.at);
    if (map.has(k)) map.set(k, (map.get(k) ?? 0) + r.amount);
  }
  return keys.map((key) => ({ key, total: map.get(key) ?? 0 }));
}

/** Suggest the next invoice number: INV-<year>-NNN, continuing the latest sequence. */
export function suggestNextInvoiceNumber(latest: string | null, now = new Date()): string {
  const year = new Intl.DateTimeFormat("en", { year: "numeric", timeZone: "Asia/Kolkata" }).format(now);
  const m = latest?.match(/(\d+)\s*$/);
  const next = m ? Number(m[1]) + 1 : 1;
  return `INV-${year}-${String(next).padStart(3, "0")}`;
}
