import { describe, it, expect } from "vitest";
import {
  paidSum,
  effectiveStatus,
  outstanding,
  monthBuckets,
  sumByMonth,
  suggestNextInvoiceNumber,
} from "@/lib/finance";

const NOW = new Date("2026-08-16T11:00:00+05:30");

const invoice = (over: Partial<Parameters<typeof effectiveStatus>[0]>) => ({
  amount: 100000,
  dueDate: new Date("2026-08-30T00:00:00+05:30"),
  status: "SENT",
  payments: [] as { amount: unknown }[],
  ...over,
});

describe("effectiveStatus", () => {
  it("derives PAID when payments cover the amount", () => {
    expect(effectiveStatus(invoice({ payments: [{ amount: 100000 }] }), NOW)).toBe("PAID");
  });
  it("derives OVERDUE past due date even when partially paid", () => {
    const inv = invoice({
      dueDate: new Date("2026-08-10T00:00:00+05:30"),
      payments: [{ amount: 40000 }],
    });
    expect(effectiveStatus(inv, NOW)).toBe("OVERDUE");
  });
  it("derives PARTIALLY_PAID before due date", () => {
    expect(effectiveStatus(invoice({ payments: [{ amount: 40000 }] }), NOW)).toBe("PARTIALLY_PAID");
  });
  it("leaves DRAFT and CANCELLED alone", () => {
    expect(effectiveStatus(invoice({ status: "DRAFT" }), NOW)).toBe("DRAFT");
    expect(effectiveStatus(invoice({ status: "CANCELLED" }), NOW)).toBe("CANCELLED");
  });
});

describe("outstanding & paidSum", () => {
  it("sums payments and never goes negative", () => {
    const inv = invoice({ payments: [{ amount: 60000 }, { amount: 60000 }] });
    expect(paidSum(inv)).toBe(120000);
    expect(outstanding(inv)).toBe(0);
  });
  it("drafts and cancelled invoices owe nothing", () => {
    expect(outstanding(invoice({ status: "DRAFT" }))).toBe(0);
  });
});

describe("month math", () => {
  it("builds 12 IST month keys, oldest first", () => {
    const keys = monthBuckets(12, NOW);
    expect(keys).toHaveLength(12);
    expect(keys[0]).toBe("2025-09");
    expect(keys[11]).toBe("2026-08");
  });
  it("sums rows into the right buckets", () => {
    const keys = monthBuckets(3, NOW); // Jun, Jul, Aug 2026
    const rows = [
      { at: new Date("2026-06-05T10:00:00+05:30"), amount: 100 },
      { at: new Date("2026-08-01T10:00:00+05:30"), amount: 50 },
      { at: new Date("2025-01-01T10:00:00+05:30"), amount: 999 }, // outside window
    ];
    const out = sumByMonth(rows, keys);
    expect(out.map((o) => o.total)).toEqual([100, 0, 50]);
  });
});

describe("suggestNextInvoiceNumber", () => {
  it("continues the trailing sequence", () => {
    expect(suggestNextInvoiceNumber("INV-2026-006", NOW)).toBe("INV-2026-007");
  });
  it("starts at 001 when there is no history", () => {
    expect(suggestNextInvoiceNumber(null, NOW)).toBe("INV-2026-001");
  });
  it("pads and rolls into the current year label", () => {
    expect(suggestNextInvoiceNumber("INV-2025-014", NOW)).toBe("INV-2026-015");
  });
});
