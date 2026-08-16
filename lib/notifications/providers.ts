/**
 * Provider abstraction for external channels (§15 of the brief).
 * Each channel resolves its provider from env at call time, so providers are
 * swappable without code changes. Secrets never reach the client — this file
 * is only ever imported by server actions and route handlers.
 */

export type ExternalChannel = "EMAIL" | "SMS" | "WHATSAPP";

export type SendInput = {
  to: string;
  subject?: string;
  body: string;
};

export type SendResult = {
  ok: boolean;
  provider: string;
  id?: string;
  error?: string;
};

export interface ChannelProvider {
  readonly name: string;
  send(input: SendInput): Promise<SendResult>;
}

/* ── Development provider: logs honestly, records provider="console" ── */

function consoleProvider(channel: ExternalChannel): ChannelProvider {
  return {
    name: "console",
    async send({ to, subject, body }) {
      // eslint-disable-next-line no-console
      console.log(
        `\n[notification:${channel.toLowerCase()}] → ${to}` +
          (subject ? `\n  subject: ${subject}` : "") +
          `\n  ${body}\n`,
      );
      return { ok: true, provider: "console" };
    },
  };
}

/* ── Email: Resend ──────────────────────────────────────────────────── */

const resendEmail: ChannelProvider = {
  name: "resend",
  async send({ to, subject, body }) {
    const key = process.env.RESEND_API_KEY;
    const from = process.env.EMAIL_FROM;
    if (!key || !from) return { ok: false, provider: "resend", error: "Resend not configured" };
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from, to: [to], subject: subject ?? "YAKOOHA", text: body }),
      });
      const data = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
      if (!res.ok) return { ok: false, provider: "resend", error: data.message ?? `HTTP ${res.status}` };
      return { ok: true, provider: "resend", id: data.id };
    } catch (e) {
      return { ok: false, provider: "resend", error: e instanceof Error ? e.message : "Network error" };
    }
  },
};

/* ── SMS / WhatsApp: Twilio ─────────────────────────────────────────── */

async function twilioSend(to: string, from: string, body: string): Promise<SendResult> {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (!sid || !token || !from) return { ok: false, provider: "twilio", error: "Twilio not configured" };
  try {
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: "POST",
      headers: {
        Authorization: "Basic " + Buffer.from(`${sid}:${token}`).toString("base64"),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ To: to, From: from, Body: body }),
    });
    const data = (await res.json().catch(() => ({}))) as { sid?: string; message?: string };
    if (!res.ok) return { ok: false, provider: "twilio", error: data.message ?? `HTTP ${res.status}` };
    return { ok: true, provider: "twilio", id: data.sid };
  } catch (e) {
    return { ok: false, provider: "twilio", error: e instanceof Error ? e.message : "Network error" };
  }
}

const twilioSms: ChannelProvider = {
  name: "twilio",
  send: ({ to, body }) => twilioSend(to, process.env.TWILIO_SMS_FROM ?? "", body),
};

const twilioWhatsApp: ChannelProvider = {
  name: "twilio",
  send: ({ to, body }) =>
    twilioSend(
      to.startsWith("whatsapp:") ? to : `whatsapp:${to}`,
      process.env.TWILIO_WHATSAPP_FROM ?? "",
      body,
    ),
};

/* ── WhatsApp: Meta Cloud API ───────────────────────────────────────── */
// Note: free-form text is only deliverable inside a 24-hour customer session.
// Outside a session, register a template with Meta and extend this provider.

const metaWhatsApp: ChannelProvider = {
  name: "meta",
  async send({ to, body }) {
    const token = process.env.META_WA_TOKEN;
    const phoneId = process.env.META_WA_PHONE_NUMBER_ID;
    if (!token || !phoneId) return { ok: false, provider: "meta", error: "Meta WhatsApp not configured" };
    try {
      const res = await fetch(`https://graph.facebook.com/v20.0/${phoneId}/messages`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: to.replace(/^whatsapp:/, "").replace(/^\+/, ""),
          type: "text",
          text: { body },
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        messages?: { id: string }[];
        error?: { message?: string };
      };
      if (!res.ok) return { ok: false, provider: "meta", error: data.error?.message ?? `HTTP ${res.status}` };
      return { ok: true, provider: "meta", id: data.messages?.[0]?.id };
    } catch (e) {
      return { ok: false, provider: "meta", error: e instanceof Error ? e.message : "Network error" };
    }
  },
};

/* ── Resolution ─────────────────────────────────────────────────────── */

export function providerFor(channel: ExternalChannel): ChannelProvider {
  switch (channel) {
    case "EMAIL":
      return process.env.EMAIL_PROVIDER === "resend" ? resendEmail : consoleProvider("EMAIL");
    case "SMS":
      return process.env.SMS_PROVIDER === "twilio" ? twilioSms : consoleProvider("SMS");
    case "WHATSAPP":
      if (process.env.WHATSAPP_PROVIDER === "twilio") return twilioWhatsApp;
      if (process.env.WHATSAPP_PROVIDER === "meta") return metaWhatsApp;
      return consoleProvider("WHATSAPP");
  }
}

export function activeProviders(): Record<ExternalChannel, string> {
  return {
    EMAIL: providerFor("EMAIL").name,
    SMS: providerFor("SMS").name,
    WHATSAPP: providerFor("WHATSAPP").name,
  };
}
