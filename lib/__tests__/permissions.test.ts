import { describe, it, expect } from "vitest";
import { can, assertPermission } from "@/lib/permissions";

describe("RBAC — partner roles", () => {
  it("both partner roles can run finance", () => {
    expect(can.viewFinance("CEO")).toBe(true);
    expect(can.viewFinance("COFOUNDER")).toBe(true);
    expect(can.recordPayments("COFOUNDER")).toBe(true);
    expect(can.sendPaymentReminders("COFOUNDER")).toBe(true);
  });
  it("future EMPLOYEE role is locked out of finance", () => {
    expect(can.viewFinance("EMPLOYEE")).toBe(false);
    expect(can.manageInvoices("EMPLOYEE")).toBe(false);
  });
  it("only the CEO can delete clients or manage the team", () => {
    expect(can.deleteClient("CEO")).toBe(true);
    expect(can.deleteClient("COFOUNDER")).toBe(false);
    expect(can.manageTeam("COFOUNDER")).toBe(false);
  });
  it("tasks: creator or CEO can delete", () => {
    expect(can.deleteTask("COFOUNDER", true)).toBe(true);
    expect(can.deleteTask("COFOUNDER", false)).toBe(false);
    expect(can.deleteTask("CEO", false)).toBe(true);
  });
});

describe("assertPermission", () => {
  it("throws a friendly error on false", () => {
    expect(() => assertPermission(false)).toThrowError(/permission/i);
    expect(() => assertPermission(true)).not.toThrow();
  });
});
