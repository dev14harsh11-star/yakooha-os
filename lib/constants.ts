/** Client-safe option lists + badge tones (no Prisma runtime imports here). */

export type Tone = "neutral" | "ink" | "ok" | "warn" | "danger" | "accent";

export const TASK_STATUSES = [
  { value: "BACKLOG", label: "Backlog", tone: "neutral" },
  { value: "TODO", label: "To Do", tone: "ink" },
  { value: "IN_PROGRESS", label: "In Progress", tone: "accent" },
  { value: "WAITING", label: "Waiting", tone: "warn" },
  { value: "REVIEW", label: "Review", tone: "warn" },
  { value: "COMPLETED", label: "Completed", tone: "ok" },
  { value: "CANCELLED", label: "Cancelled", tone: "neutral" },
] as const;

export const TASK_PRIORITIES = [
  { value: "LOW", label: "Low", tone: "neutral" },
  { value: "MEDIUM", label: "Medium", tone: "ink" },
  { value: "HIGH", label: "High", tone: "warn" },
  { value: "URGENT", label: "Urgent", tone: "danger" },
] as const;

export const INVOICE_STATUSES = [
  { value: "DRAFT", label: "Draft", tone: "neutral" },
  { value: "SENT", label: "Sent", tone: "ink" },
  { value: "PARTIALLY_PAID", label: "Partially paid", tone: "warn" },
  { value: "PAID", label: "Paid", tone: "ok" },
  { value: "OVERDUE", label: "Overdue", tone: "danger" },
  { value: "CANCELLED", label: "Cancelled", tone: "neutral" },
] as const;

export const PROJECT_STATUSES = [
  { value: "PLANNING", label: "Planning", tone: "neutral" },
  { value: "ACTIVE", label: "Active", tone: "accent" },
  { value: "ON_HOLD", label: "On hold", tone: "warn" },
  { value: "AT_RISK", label: "At risk", tone: "danger" },
  { value: "COMPLETED", label: "Completed", tone: "ok" },
  { value: "ARCHIVED", label: "Archived", tone: "neutral" },
] as const;

export const CLIENT_STATUSES = [
  { value: "LEAD", label: "Lead", tone: "warn" },
  { value: "ACTIVE", label: "Active", tone: "ok" },
  { value: "PAUSED", label: "Paused", tone: "neutral" },
  { value: "CHURNED", label: "Churned", tone: "neutral" },
] as const;

export const MEETING_TYPES = [
  { value: "CLIENT", label: "Client" },
  { value: "INTERNAL", label: "Internal" },
  { value: "SALES", label: "Sales" },
  { value: "STRATEGY", label: "Strategy" },
  { value: "REVIEW", label: "Review" },
  { value: "OTHER", label: "Other" },
] as const;

export const EXPENSE_CATEGORIES = [
  { value: "SOFTWARE", label: "Software" },
  { value: "ADVERTISING", label: "Advertising" },
  { value: "TRAVEL", label: "Travel" },
  { value: "OFFICE", label: "Office" },
  { value: "CONTRACTORS", label: "Contractors" },
  { value: "EQUIPMENT", label: "Equipment" },
  { value: "MARKETING", label: "Marketing" },
  { value: "OTHER", label: "Other" },
] as const;

export const PAYMENT_METHODS = [
  { value: "BANK_TRANSFER", label: "Bank transfer" },
  { value: "UPI", label: "UPI" },
  { value: "CARD", label: "Card" },
  { value: "CASH", label: "Cash" },
  { value: "OTHER", label: "Other" },
] as const;

export const EXTERNAL_CHANNELS = [
  { value: "EMAIL", label: "Email" },
  { value: "WHATSAPP", label: "WhatsApp" },
  { value: "SMS", label: "SMS" },
] as const;

export function labelFor(
  list: readonly { value: string; label: string }[],
  value: string,
): string {
  return list.find((o) => o.value === value)?.label ?? value;
}

export function toneFor(
  list: readonly { value: string; tone?: Tone }[],
  value: string,
): Tone {
  return (list.find((o) => o.value === value)?.tone ?? "neutral") as Tone;
}
