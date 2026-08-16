import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { SectionHeader } from "@/components/ui/feedback";
import { Badge, Avatar } from "@/components/ui/primitives";
import { ProfileForm, PasswordForm } from "@/components/settings/settings-forms";
import { ClearDataButton } from "@/components/settings/danger-zone";
import { activeProviders } from "@/lib/notifications/providers";
import { fmtDate } from "@/lib/format";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const session = await requireUser();

  const [me, team] = await Promise.all([
    prisma.user.findUniqueOrThrow({
      where: { id: session.id },
      select: { name: true, email: true, title: true, phone: true },
    }),
    prisma.user.findMany({
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true, email: true, title: true, role: true, createdAt: true },
    }),
  ]);

  const providers = activeProviders();
  const providerRows = [
    { channel: "Email", value: providers.EMAIL },
    { channel: "SMS", value: providers.SMS },
    { channel: "WhatsApp", value: providers.WHATSAPP },
  ];

  return (
    <div className="space-y-12 fade-up">
      <section className="space-y-4">
        <SectionHeader index="01" title="Profile" />
        <ProfileForm
          defaults={{
            name: me.name,
            email: me.email,
            title: me.title ?? "",
            phone: me.phone ?? "",
          }}
        />
      </section>

      <section className="space-y-4">
        <SectionHeader index="02" title="Password" />
        <PasswordForm />
      </section>

      <section className="space-y-4">
        <SectionHeader index="03" title="Delivery providers" />
        <p className="max-w-lg text-sm text-ink-2">
          Reminders and payment nudges go out through these channels. <span className="font-mono text-xs">console</span> means
          messages are printed to the server log — wire real keys in <span className="font-mono text-xs">.env</span> to go live.
        </p>
        <div className="max-w-md">
          {providerRows.map((p) => (
            <div key={p.channel} className="flex items-center justify-between border-b hairline py-3">
              <span className="text-sm">{p.channel}</span>
              <Badge tone={p.value === "console" ? "neutral" : "ok"}>{p.value}</Badge>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <SectionHeader index="04" title="Partners" />
        <div className="max-w-2xl">
          {team.map((u) => (
            <div key={u.id} className="flex items-center gap-3 border-b hairline py-3.5">
              <Avatar name={u.name} />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">
                  {u.name}
                  {u.id === session.id && <span className="eyebrow ml-2">you</span>}
                </span>
                <span className="eyebrow">{u.title ?? u.email}</span>
              </span>
              <span className="hidden text-xs text-ink-3 sm:inline">since {fmtDate(u.createdAt)}</span>
              <Badge tone={u.role === "CEO" ? "ink" : "neutral"}>{u.role === "CEO" ? "CEO" : "Co-founder"}</Badge>
            </div>
          ))}
        </div>
        <p className="eyebrow">Fixed three-partner workspace · roles are set in the database.</p>
      </section>

      <section className="space-y-4">
        <SectionHeader index="05" title="Danger zone" />
        {session.role === "CEO" ? (
          <div className="max-w-lg space-y-3">
            <p className="text-sm text-ink-2">
              Remove the demo/seed content and start with an empty workspace. Deletes every
              client, project, task, meeting, invoice, payment, expense, note, notification
              and activity record. Partner accounts and passwords are kept.
            </p>
            <ClearDataButton />
          </div>
        ) : (
          <p className="text-sm text-ink-3">Only the CEO account can clear workspace data.</p>
        )}
      </section>
    </div>
  );
}
