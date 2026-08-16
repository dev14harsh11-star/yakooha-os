import { prisma } from "@/lib/db";
import { providerFor, type ExternalChannel, type SendResult } from "@/lib/notifications/providers";

export type DispatchInput = {
  channel: ExternalChannel;
  to: string | null | undefined;
  subject?: string;
  body: string;
  invoiceId?: string;
  notificationId?: string;
  sentById?: string;
};

export type DispatchResult = SendResult & { channel: ExternalChannel; status: string };

/**
 * Send through the configured provider and record an honest
 * NotificationDelivery row (SENT / FAILED / SKIPPED — never faked).
 */
export async function dispatch(input: DispatchInput): Promise<DispatchResult> {
  const { channel, to } = input;

  if (!to) {
    await prisma.notificationDelivery.create({
      data: {
        channel,
        to: "—",
        provider: "none",
        status: "SKIPPED",
        error: channel === "EMAIL" ? "No email on file" : "No phone on file",
        message: input.body,
        invoiceId: input.invoiceId,
        notificationId: input.notificationId,
        sentById: input.sentById,
      },
    });
    return {
      ok: false,
      provider: "none",
      channel,
      status: "SKIPPED",
      error: channel === "EMAIL" ? "No email on file" : "No phone on file",
    };
  }

  const provider = providerFor(channel);
  const result = await provider.send({ to, subject: input.subject, body: input.body });

  await prisma.notificationDelivery.create({
    data: {
      channel,
      to,
      provider: result.provider,
      status: result.ok ? "SENT" : "FAILED",
      error: result.error,
      message: input.body,
      invoiceId: input.invoiceId,
      notificationId: input.notificationId,
      sentById: input.sentById,
    },
  });

  return { ...result, channel, status: result.ok ? "SENT" : "FAILED" };
}
