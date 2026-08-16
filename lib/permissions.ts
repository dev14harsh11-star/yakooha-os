/**
 * RBAC — enforced server-side in every action (never UI-only).
 * Partner roles today: CEO (Harsh), COFOUNDER (Yash, Kunal).
 * ADMIN / EMPLOYEE exist for future hires.
 */
export type Role = "CEO" | "COFOUNDER" | "ADMIN" | "EMPLOYEE";

const FINANCE_ROLES: Role[] = ["CEO", "COFOUNDER"];
const MANAGE_ROLES: Role[] = ["CEO", "COFOUNDER", "ADMIN"];

export const can = {
  viewFinance: (role: Role) => FINANCE_ROLES.includes(role),
  manageInvoices: (role: Role) => FINANCE_ROLES.includes(role),
  recordPayments: (role: Role) => FINANCE_ROLES.includes(role),
  manageExpenses: (role: Role) => MANAGE_ROLES.includes(role),
  manageClients: (role: Role) => MANAGE_ROLES.includes(role),
  deleteClient: (role: Role) => role === "CEO",
  manageProjects: (role: Role) => MANAGE_ROLES.includes(role),
  sendPaymentReminders: (role: Role) => FINANCE_ROLES.includes(role),
  manageTeam: (role: Role) => role === "CEO",
  deleteTask: (role: Role, isCreator: boolean) => isCreator || role === "CEO",
};

export function assertPermission(ok: boolean): asserts ok {
  if (!ok) throw new Error("You don't have permission to perform this action.");
}
