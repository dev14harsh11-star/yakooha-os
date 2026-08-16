import { inr, monthLabel } from "@/lib/format";

/**
 * Minimal 12-month bar chart (§ revenue): revenue in ink, expenses in grey,
 * rendered as pure SVG on the server. Hover a bar for the exact figure.
 */
export function RevenueChart({
  data,
}: {
  data: { key: string; revenue: number; expenses: number }[];
}) {
  const W = 720;
  const H = 220;
  const padB = 26;
  const padT = 10;
  const max = Math.max(1, ...data.map((d) => Math.max(d.revenue, d.expenses)));
  const slot = W / data.length;
  const barW = Math.min(16, slot * 0.28);
  const y = (v: number) => H - padB - (v / max) * (H - padB - padT);

  return (
    <div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        role="img"
        aria-label="Revenue versus expenses by month"
      >
        {/* baseline + quarter gridlines */}
        {[0.25, 0.5, 0.75].map((f) => (
          <line
            key={f}
            x1={0}
            x2={W}
            y1={y(max * f)}
            y2={y(max * f)}
            stroke="#323A41"
            strokeWidth={1}
          />
        ))}
        <line x1={0} x2={W} y1={H - padB} y2={H - padB} stroke="#48545E" strokeWidth={1} />

        {data.map((d, i) => {
          const cx = i * slot + slot / 2;
          return (
            <g key={d.key}>
              <rect
                x={cx - barW - 1.5}
                y={y(d.revenue)}
                width={barW}
                height={H - padB - y(d.revenue)}
                fill="#579DFF"
              >
                <title>{`${monthLabel(d.key)} · revenue ${inr(d.revenue)}`}</title>
              </rect>
              <rect
                x={cx + 1.5}
                y={y(d.expenses)}
                width={barW}
                height={H - padB - y(d.expenses)}
                fill="#48545E"
              >
                <title>{`${monthLabel(d.key)} · expenses ${inr(d.expenses)}`}</title>
              </rect>
              <text
                x={cx}
                y={H - 8}
                textAnchor="middle"
                fontSize={9}
                fontFamily="var(--font-mono)"
                fill="#8C9BAB"
                letterSpacing="0.08em"
              >
                {monthLabel(d.key).toUpperCase()}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="mt-2 flex gap-5">
        <span className="eyebrow flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-accent" /> Revenue
        </span>
        <span className="eyebrow flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-line-strong" /> Expenses
        </span>
      </div>
    </div>
  );
}
