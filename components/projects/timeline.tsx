import { fmtDate } from "@/lib/format";
import { cn } from "@/lib/utils";

type Marker = { id: string; label: string; at: Date; done: boolean };

/**
 * Simple project timeline (§ projects): a rail from start → deadline,
 * a "today" tick, and each dated task plotted along it.
 */
export function ProjectTimeline({
  start,
  deadline,
  markers,
  now,
}: {
  start: Date;
  deadline: Date;
  markers: Marker[];
  now: Date;
}) {
  const span = Math.max(deadline.getTime() - start.getTime(), 1);
  const pct = (d: Date) =>
    Math.min(100, Math.max(0, ((d.getTime() - start.getTime()) / span) * 100));
  const todayPct = pct(now);
  const overdue = now > deadline;

  return (
    <div>
      <div className="relative mt-6 h-14">
        {/* rail */}
        <div className="absolute left-0 right-0 top-6 h-px bg-line-strong" />
        {/* elapsed */}
        <div
          className={cn("absolute top-6 h-px", overdue ? "bg-danger" : "bg-ink")}
          style={{ left: 0, width: `${todayPct}%` }}
        />
        {/* today tick */}
        <div
          className="absolute top-2 flex -translate-x-1/2 flex-col items-center"
          style={{ left: `${todayPct}%` }}
        >
          <span className="eyebrow mb-1 whitespace-nowrap text-accent">Today</span>
          <span className="h-6 w-px bg-accent" />
        </div>
        {/* endpoints */}
        <span className="absolute left-0 top-6 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-ink bg-paper" />
        <span
          className={cn(
            "absolute right-0 top-6 h-2 w-2 translate-x-1/2 -translate-y-1/2 rounded-full border bg-paper",
            overdue ? "border-danger" : "border-ink",
          )}
        />
        {/* task markers */}
        {markers.map((m) => (
          <span
            key={m.id}
            title={`${m.label} · ${fmtDate(m.at)}`}
            className={cn(
              "absolute top-6 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45",
              m.done ? "bg-ok" : m.at < now ? "bg-danger" : "bg-surface ring-1 ring-ink",
            )}
            style={{ left: `${pct(m.at)}%` }}
          />
        ))}
      </div>
      <div className="mt-1 flex justify-between">
        <span className="eyebrow">{fmtDate(start)}</span>
        <span className={cn("eyebrow", overdue && "text-danger")}>{fmtDate(deadline)}</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
        <span className="eyebrow flex items-center gap-1.5">
          <span className="h-2 w-2 rotate-45 bg-surface ring-1 ring-ink" /> Task due
        </span>
        <span className="eyebrow flex items-center gap-1.5">
          <span className="h-2 w-2 rotate-45 bg-ok" /> Completed
        </span>
        <span className="eyebrow flex items-center gap-1.5">
          <span className="h-2 w-2 rotate-45 bg-danger" /> Overdue
        </span>
      </div>
    </div>
  );
}
