import { ArrowUpRightIcon, ChevronRightIcon } from "lucide-react";
import Link from "next/link";

import { formatCount } from "@/lib/format";
import { cn } from "@/lib/utils";

import { bandRange, classificationLabel, type MembershipOverview, type UnitCount } from "../schemas";

type Figures = MembershipOverview["figures"];

/**
 * The headline figures as one ledger, not a row of floating cards: each cell
 * is a label, a count and one line of context. Counts only, never a date.
 */
export function FiguresLedger({
  figures,
  links,
}: {
  figures: Figures;
  links: { approvals?: string; notMembers?: string; active?: string };
}) {
  const delta = figures.joinedThisMonth - figures.joinedLastMonth;
  return (
    <section aria-label="Membership figures" className="overflow-hidden rounded-[14px] border bg-card">
      <dl className="grid grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr_1fr]">
        <div className="col-span-2 flex flex-col gap-3 border-b p-4 sm:p-5 lg:col-span-1 lg:border-r lg:border-b-0">
          <dt className="text-[13px] font-medium text-muted-foreground">Active members</dt>
          <dd className="flex flex-col gap-3">
            <Figure value={figures.active.total} href={links.active} />
            <GenderSplit split={figures.active} />
          </dd>
        </div>
        <Cell
          label="Awaiting approval"
          value={figures.pending}
          context={figures.pending === 1 ? "Registration to review" : "Registrations to review"}
          href={links.approvals}
          attention={figures.pending > 0}
          className="border-r border-b lg:border-b-0"
        />
        <Cell
          label="Joined this month"
          value={figures.joinedThisMonth}
          context={
            figures.joinedLastMonth === 0 && figures.joinedThisMonth === 0
              ? "None last month either"
              : `${formatCount(figures.joinedLastMonth)} last month${delta === 0 ? "" : delta > 0 ? `, ${formatCount(delta)} more now` : `, ${formatCount(-delta)} fewer now`}`
          }
          className="border-b lg:border-r lg:border-b-0"
        />
        <Cell
          label="Not members"
          value={figures.notMembers}
          context="On record, no open membership"
          href={links.notMembers}
          className="border-r"
        />
        <Cell label="Ended this year" value={figures.endedThisYear} context="Memberships closed since 1 January" />
      </dl>
    </section>
  );
}

function Figure({ value, href, small = false }: { value: number; href?: string; small?: boolean }) {
  const text = (
    <span
      className={cn(
        "font-heading leading-none font-semibold tracking-tight text-foreground tabular-nums",
        small ? "text-[1.625rem]" : "text-[2.25rem] sm:text-[2.5rem]",
      )}
    >
      {formatCount(value)}
    </span>
  );
  return href ? (
    <Link href={href} className="group inline-flex w-fit items-start gap-1 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
      {text}
      <ArrowUpRightIcon className="mt-0.5 size-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" aria-hidden />
    </Link>
  ) : (
    text
  );
}

function Cell({
  label,
  value,
  context,
  href,
  attention = false,
  className,
}: {
  label: string;
  value: number;
  context: string;
  href?: string;
  attention?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-2 p-4 sm:p-5", className)}>
      <dt className="flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground">
        {attention ? <span className="size-2 shrink-0 rounded-full bg-warning" aria-hidden /> : null}
        {label}
      </dt>
      <dd className="flex flex-col gap-1.5">
        <Figure value={value} href={href} small />
        <span className="text-xs leading-4 text-pretty text-muted-foreground">{context}</span>
      </dd>
    </div>
  );
}

/** Female / male / not recorded as one segmented bar with the counts in words beside it. */
export function GenderSplit({ split }: { split: { total: number; female: number; male: number; unknown: number } }) {
  if (split.total === 0) return <p className="text-xs text-muted-foreground">No active members in this view.</p>;
  const parts = [
    { key: "female", label: "Female", value: split.female, className: "bg-viz-a" },
    { key: "male", label: "Male", value: split.male, className: "bg-viz-b" },
    { key: "unknown", label: "Not recorded", value: split.unknown, className: "bg-muted-foreground/35" },
  ].filter((p) => p.value > 0);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex h-2 w-full gap-0.5 overflow-hidden rounded-full" aria-hidden>
        {parts.map((p) => (
          <span key={p.key} className={cn("h-full first:rounded-l-full last:rounded-r-full", p.className)} style={{ flexGrow: p.value }} />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {parts.map((p) => (
          <li key={p.key} className="inline-flex items-center gap-1.5">
            <span className={cn("size-2 rounded-[2px]", p.className)} aria-hidden />
            {p.label} <span className="font-semibold text-foreground tabular-nums">{formatCount(p.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Active members by the church's own age groups (settings), sub-groups
 * indented under their group. One hue, length = count, value at the tip.
 */
export function AgeGroupBars({
  groups,
  unknown,
  hrefFor,
}: {
  groups: Figures["ageGroups"];
  unknown: Figures["unknownAge"];
  hrefFor?: (ageGroupId: string) => string;
}) {
  const max = Math.max(1, unknown.total, ...groups.map((g) => g.total));
  const rows: { id: string; label: string; range: string | null; value: number; female: number; male: number; depth: number }[] = [];
  for (const g of groups) {
    rows.push({ id: g.id, label: g.label, range: bandRange(g), value: g.total, female: g.female, male: g.male, depth: 0 });
    for (const c of g.children) {
      rows.push({ id: c.id, label: c.label, range: bandRange(c), value: c.total, female: c.female, male: c.male, depth: 1 });
    }
  }
  return (
    <div className="flex flex-col">
      <ul className="flex flex-col">
        {rows.map((row) => (
          <BarRow
            key={row.id}
            label={row.label}
            hint={row.range}
            value={row.value}
            max={max}
            depth={row.depth}
            detail={row.value > 0 ? `${formatCount(row.female)} female · ${formatCount(row.male)} male` : undefined}
            href={hrefFor?.(row.id)}
          />
        ))}
        {unknown.total > 0 ? (
          <BarRow
            label="Age not recorded"
            hint={null}
            value={unknown.total}
            max={max}
            depth={0}
            muted
            detail="Add a date of birth to place them in a group"
            href={hrefFor?.("unknown")}
          />
        ) : null}
      </ul>
    </div>
  );
}

function BarRow({
  label,
  hint,
  value,
  max,
  depth,
  detail,
  href,
  muted = false,
}: {
  label: string;
  hint: string | null;
  value: number;
  max: number;
  depth: number;
  detail?: string;
  href?: string;
  muted?: boolean;
}) {
  const pct = Math.max(value > 0 ? 1.5 : 0, (value / max) * 100);
  const body = (
    <>
      <span className={cn("flex min-w-0 items-baseline gap-2", depth > 0 && "pl-4")}>
        <span className={cn("truncate text-sm", depth === 0 ? "font-medium text-foreground" : "text-foreground/85")}>{label}</span>
        {hint ? <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{hint}</span> : null}
      </span>
      <span className={cn("flex min-w-0 items-center gap-2", depth > 0 && "pl-4")}>
        <span className="relative h-2.5 min-w-0 flex-1" aria-hidden>
          <span
            className={cn(
              "absolute inset-y-0 left-0 rounded-r-[4px]",
              muted ? "bg-muted-foreground/40" : depth === 0 ? "bg-viz-a" : "bg-viz-a/70",
            )}
            style={{ width: `${pct}%` }}
          />
        </span>
        <span className="w-12 shrink-0 text-right text-sm font-semibold text-foreground tabular-nums">{formatCount(value)}</span>
      </span>
      {detail ? (
        <span className={cn("text-xs text-muted-foreground sm:col-start-2", depth > 0 && "pl-4")}>{detail}</span>
      ) : null}
    </>
  );
  const layout = "grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-[minmax(9rem,13rem)_1fr] sm:items-center sm:gap-x-4";
  return (
    <li className="border-b border-border/60 last:border-b-0">
      {href ? (
        <Link
          href={href}
          className={cn(layout, "-mx-2 rounded-md px-2 outline-none transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring")}
        >
          {body}
          <span className="sr-only">. Open in the directory</span>
        </Link>
      ) : (
        <div className={layout}>{body}</div>
      )}
    </li>
  );
}

/**
 * Active members per unit (or holders per role), longest first, top rows
 * with the rest one disclosure away. A row narrows the overview to that unit.
 */
export function DistributionList({
  rows,
  empty,
  hrefFor,
  showClassification = false,
  limit = 8,
}: {
  rows: { key: string; label: string; hint?: string; value: number }[];
  empty: React.ReactNode;
  hrefFor?: (key: string) => string | undefined;
  showClassification?: boolean;
  limit?: number;
}) {
  if (rows.length === 0) return <p className="py-6 text-center text-sm text-pretty text-muted-foreground">{empty}</p>;
  const sorted = [...rows].sort((a, b) => b.value - a.value || a.label.localeCompare(b.label));
  const max = Math.max(1, ...sorted.map((r) => r.value));
  const head = sorted.slice(0, limit);
  const rest = sorted.slice(limit);
  const render = (row: (typeof rows)[number]) => (
    <BarRow
      key={row.key}
      label={row.label}
      hint={showClassification ? (row.hint ?? null) : null}
      value={row.value}
      max={max}
      depth={0}
      href={hrefFor?.(row.key)}
    />
  );
  return (
    <div>
      <ul>{head.map(render)}</ul>
      {rest.length > 0 ? (
        <details className="group">
          <summary className="mt-1 inline-flex cursor-pointer list-none items-center gap-1 rounded-md py-1.5 text-sm font-medium text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
            <ChevronRightIcon className="size-4 transition-transform group-open:rotate-90" aria-hidden />
            <span className="group-open:hidden">Show {formatCount(rest.length)} more</span>
            <span className="hidden group-open:inline">Show fewer</span>
          </summary>
          <ul>{rest.map(render)}</ul>
        </details>
      ) : null}
    </div>
  );
}

export function unitRows(units: UnitCount[]) {
  return units.map((u) => ({ key: u.unitId, label: u.name, hint: classificationLabel(u.classification), value: u.total }));
}
