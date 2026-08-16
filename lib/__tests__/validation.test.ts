import { describe, it, expect } from "vitest";
import {
  taskSchema,
  reminderSchema,
  invoiceSchema,
  paymentReminderSchema,
  firstError,
} from "@/lib/validation";

describe("taskSchema", () => {
  it("accepts a minimal valid task", () => {
    const r = taskSchema.safeParse({ title: "Fix bug", assigneeId: "ckvalidassignee01" });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.priority).toBe("MEDIUM");
  });
  it("rejects a one-character title", () => {
    const r = taskSchema.safeParse({ title: "x", assigneeId: "ckvalidassignee01" });
    expect(r.success).toBe(false);
  });
});

describe("reminderSchema", () => {
  it("requires at least one channel", () => {
    const r = reminderSchema.safeParse({
      taskId: "ckvalidtask000001",
      date: "2026-08-20",
      time: "09:30",
      channels: [],
    });
    expect(r.success).toBe(false);
    if (!r.success) expect(firstError(r.error)).toMatch(/channel/i);
  });
});

describe("invoiceSchema", () => {
  it("accepts rupees with optional paise", () => {
    expect(
      invoiceSchema.safeParse({
        clientId: "ckvalidclient0001",
        number: "INV-2026-007",
        amount: "45000",
        issueDate: "2026-08-16",
        dueDate: "2026-08-30",
      }).success,
    ).toBe(true);
  });
  it("rejects negative or malformed amounts", () => {
    const r = invoiceSchema.safeParse({
      clientId: "ckvalidclient0001",
      number: "INV-2026-008",
      amount: "-500",
      issueDate: "2026-08-16",
      dueDate: "2026-08-30",
    });
    expect(r.success).toBe(false);
  });
});

describe("paymentReminderSchema", () => {
  it("only allows external channels", () => {
    const bad = paymentReminderSchema.safeParse({
      invoiceId: "ckvalidinvoice001",
      channels: ["IN_APP"],
    });
    expect(bad.success).toBe(false);
    const good = paymentReminderSchema.safeParse({
      invoiceId: "ckvalidinvoice001",
      channels: ["EMAIL", "WHATSAPP"],
    });
    expect(good.success).toBe(true);
  });
});
