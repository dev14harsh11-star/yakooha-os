import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import type { Prisma } from "@prisma/client";
import { EmptyState } from "@/components/ui/feedback";
import { Badge, Avatar } from "@/components/ui/primitives";
import { FilterSearch, FilterSelect } from "@/components/ui/filters";
import { ClientCreateButton } from "@/components/clients/client-form";
import { CLIENT_STATUSES, labelFor, toneFor } from "@/lib/constants";
import { inr } from "@/lib/format";
import { outstanding } from "@/lib/finance";

export const metadata: Metadata = { title: "Clients" };

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function ClientsPage({ searchParams }: { searchParams: SP }) {
  const user = await requireUser();
  const sp = await searchParams;
  const get = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);

  const where: Prisma.ClientWhereInput = {};
  if (get("status")) where.status = get("status") as Prisma.ClientWhereInput["status"];
  if (get("q")) where.name = { contains: get("q"), mode: "insensitive" };

  const [clients, users] = await Promise.all([
    prisma.client.findMany({
      where,
      include: {
        owner: { select: { name: true } },
        invoices: { where: { status: { notIn: ["CANCELLED", "DRAFT"] } }, include: { payments: true } },
        _count: { select: { projects: true } },
      },
      orderBy: { name: "asc" },
      take: 100,
    }),
    prisma.user.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);

  return (
    <div className="space-y-6 fade-up">
      <div className="flex flex-wrap items-center gap-2">
        <FilterSearch placeholder="Search clients…" />
        <FilterSelect param="status" allLabel="All statuses" options={CLIENT_STATUSES} className="w-36" />
        <div className="ml-auto">
          <ClientCreateButton users={users} defaultOwnerId={user.id} />
        </div>
      </div>

      {clients.length === 0 ? (
        <EmptyState title="No clients yet" hint="Add the first client to open a workspace for them." />
      ) : (
        <div>
          <div className="hidden grid-cols-[1fr_auto_auto_auto_auto] items-center gap-4 border-b hairline pb-2 md:grid">
            <span className="eyebrow">Client</span>
            <span className="eyebrow w-20">Owner</span>
            <span className="eyebrow w-24 text-right">Contract</span>
            <span className="eyebrow w-24 text-right">Outstanding</span>
            <span className="eyebrow w-20 text-right">Status</span>
          </div>
          {clients.map((c) => {
            const due = c.invoices.reduce((s, inv) => s + outstanding(inv), 0);
            return (
              <Link
                key={c.id}
                href={`/clients/${c.id}`}
                className="grid grid-cols-2 items-center gap-x-4 gap-y-1 border-b hairline py-3.5 transition hover:bg-surface md:grid-cols-[1fr_auto_auto_auto_auto]"
              >
                <span className="col-span-2 min-w-0 md:col-span-1">
                  <span className="block truncate text-sm font-medium">{c.name}</span>
                  <span className="eyebrow">
                    {c.industry ?? "—"} · {c._count.projects} project{c._count.projects === 1 ? "" : "s"}
                  </span>
                </span>
                <span className="hidden w-20 md:block">
                  <Avatar name={c.owner.name} />
                </span>
                <span className="tabular w-24 text-right text-sm">
                  {c.contractValue ? inr(Number(c.contractValue)) : "—"}
                </span>
                <span className={`tabular w-24 text-right text-sm ${due > 0 ? "font-semibold" : "text-ink-3"}`}>
                  {due > 0 ? inr(due) : "—"}
                </span>
                <span className="flex w-full justify-end md:w-20">
                  <Badge tone={toneFor(CLIENT_STATUSES, c.status)}>
                    {labelFor(CLIENT_STATUSES, c.status)}
                  </Badge>
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
