import { formatCount } from "@/lib/format";
import { cn } from "@/lib/utils";

const PARTS = [
  { key: "pending", label: "Awaiting approval", bar: "bg-warning" },
  { key: "active", label: "Active", bar: "bg-success" },
  { key: "ended", label: "Ended", bar: "bg-neutral" },
] as const;

/**
 * Share of the three membership states the summary already returns.
 * Not a time trend: the API does not provide one.
 */
export function MembershipStanding({
  pending,
  active,
  ended,
}: {
  pending: number;
  active: number;
  ended: number;
}) {
  const values = { pending, active, ended };
  const total = pending + active + ended;
  if (total === 0) {
    return <p className="text-sm text-muted-foreground">No memberships recorded yet.</p>;
  }

  return (
    <div>
      <p className="text-[13px] font-medium text-muted-foreground">How membership stands</p>
      <div
        className="mt-2 flex h-2 overflow-hidden rounded-full bg-muted"
        role="img"
        aria-label={`${formatCount(pending)} awaiting approval, ${formatCount(active)} active, ${formatCount(ended)} ended`}
      >
        {PARTS.filter((part) => values[part.key] > 0).map((part) => (
          <div
            key={part.key}
            className={cn("h-full", part.bar)}
            style={{ width: `${(values[part.key] / total) * 100}%` }}
          />
        ))}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {PARTS.map((part) => (
          <li key={part.key} className="flex items-center gap-1.5">
            <span className={cn("size-1.5 rounded-full", part.bar)} aria-hidden />
            {part.label}
            <span className="font-medium text-foreground tabular-nums">{formatCount(values[part.key])}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
