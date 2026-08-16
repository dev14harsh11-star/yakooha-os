import { z } from "zod";

/** Zod schemas — every server action validates input through these. */

const cuidLike = z.string().min(10).max(40);
const optional = (s: z.ZodString) => s.optional().or(z.literal("").transform(() => undefined));

export const taskSchema = z.object({
  title: z.string().trim().min(2, "Give the task a title.").max(200),
  description: optional(z.string().max(5000)),
  assigneeId: cuidLike,
  clientId: optional(cuidLike),
  projectId: optional(cuidLike),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).default("MEDIUM"),
  status: z
    .enum(["BACKLOG", "TODO", "IN_PROGRESS", "WAITING", "REVIEW", "COMPLETED", "CANCELLED"])
    .default("TODO"),
  dueDate: optional(z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date")),
  dueTime: optional(z.string().regex(/^\d{2}:\d{2}$/, "Invalid time")),
  tags: optional(z.string().max(300)),
});

export const taskStatusSchema = z.enum([
  "BACKLOG", "TODO", "IN_PROGRESS", "WAITING", "REVIEW", "COMPLETED", "CANCELLED",
]);

export const commentSchema = z.object({
  taskId: cuidLike,
  body: z.string().trim().min(1, "Write a comment first.").max(3000),
});

export const reminderSchema = z.object({
  taskId: cuidLike,
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date."),
  time: z.string().regex(/^\d{2}:\d{2}$/, "Pick a time."),
  channels: z.array(z.enum(["IN_APP", "EMAIL", "SMS", "WHATSAPP"])).min(1, "Pick a channel."),
});

export const clientSchema = z.object({
  name: z.string().trim().min(2, "Client needs a name.").max(120),
  industry: optional(z.string().max(80)),
  status: z.enum(["LEAD", "ACTIVE", "PAUSED", "CHURNED"]).default("ACTIVE"),
  contactName: optional(z.string().max(120)),
  contactEmail: optional(z.string().email("Invalid email")),
  contactPhone: optional(z.string().max(20)),
  ownerId: cuidLike,
  startDate: optional(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)),
  contractValue: optional(z.string().regex(/^\d+(\.\d{1,2})?$/, "Numbers only")),
  notes: optional(z.string().max(5000)),
});

export const projectSchema = z.object({
  name: z.string().trim().min(2, "Project needs a name.").max(120),
  description: optional(z.string().max(5000)),
  clientId: cuidLike,
  ownerId: cuidLike,
  status: z.enum(["PLANNING", "ACTIVE", "ON_HOLD", "AT_RISK", "COMPLETED", "ARCHIVED"]).default("PLANNING"),
  startDate: optional(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)),
  deadline: optional(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)),
  budget: optional(z.string().regex(/^\d+(\.\d{1,2})?$/, "Numbers only")),
});

export const meetingSchema = z.object({
  title: z.string().trim().min(2, "Meeting needs a title.").max(160),
  type: z.enum(["CLIENT", "INTERNAL", "SALES", "STRATEGY", "REVIEW", "OTHER"]).default("INTERNAL"),
  clientId: optional(cuidLike),
  projectId: optional(cuidLike),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date."),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, "Pick a start time."),
  endTime: optional(z.string().regex(/^\d{2}:\d{2}$/)),
  location: optional(z.string().max(160)),
  agenda: optional(z.string().max(5000)),
  participantIds: z.array(cuidLike).default([]),
});

export const minutesSchema = z.object({
  meetingId: cuidLike,
  discussion: optional(z.string().max(20000)),
  decisions: optional(z.string().max(20000)),
  actionItems: z
    .array(
      z.object({
        description: z.string().trim().min(2).max(500),
        ownerId: optional(cuidLike),
        dueDate: optional(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)),
      }),
    )
    .default([]),
});

export const invoiceSchema = z.object({
  clientId: cuidLike,
  projectId: optional(cuidLike),
  number: z.string().trim().min(3).max(40),
  amount: z.string().regex(/^\d+(\.\d{1,2})?$/, "Numbers only"),
  issueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick an issue date."),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a due date."),
  status: z.enum(["DRAFT", "SENT"]).default("SENT"),
  notes: optional(z.string().max(2000)),
});

export const paymentSchema = z.object({
  invoiceId: cuidLike,
  amount: z.string().regex(/^\d+(\.\d{1,2})?$/, "Numbers only"),
  paidDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date."),
  method: z.enum(["BANK_TRANSFER", "UPI", "CARD", "CASH", "OTHER"]).default("BANK_TRANSFER"),
  reference: optional(z.string().max(120)),
});

export const paymentReminderSchema = z.object({
  invoiceId: cuidLike,
  channels: z.array(z.enum(["EMAIL", "SMS", "WHATSAPP"])).min(1, "Pick at least one channel."),
  note: optional(z.string().max(500)),
});

export const expenseSchema = z.object({
  amount: z.string().regex(/^\d+(\.\d{1,2})?$/, "Numbers only"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date."),
  category: z.enum(["SOFTWARE", "ADVERTISING", "TRAVEL", "OFFICE", "CONTRACTORS", "EQUIPMENT", "MARKETING", "OTHER"]),
  description: z.string().trim().min(2, "What was this for?").max(500),
  clientId: optional(cuidLike),
  projectId: optional(cuidLike),
  method: z.enum(["BANK_TRANSFER", "UPI", "CARD", "CASH", "OTHER"]).default("UPI"),
  notes: optional(z.string().max(2000)),
});

export const noteSchema = z.object({
  title: optional(z.string().max(120)),
  body: z.string().trim().min(1, "Write something first.").max(10000),
});

export const profileSchema = z.object({
  name: z.string().trim().min(2).max(100),
  title: optional(z.string().max(100)),
  phone: optional(z.string().max(20)),
});

export const passwordSchema = z
  .object({
    current: z.string().min(8, "Current password required."),
    next: z.string().min(10, "Use at least 10 characters."),
    confirm: z.string(),
  })
  .refine((d) => d.next === d.confirm, { message: "Passwords don't match.", path: ["confirm"] });

export function firstError(err: z.ZodError): string {
  return err.errors[0]?.message ?? "Invalid input.";
}
