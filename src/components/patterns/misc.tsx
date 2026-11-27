import { Building2Icon, NetworkIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/** Where a grant applies. Unit names come from a list the caller may read. */
export function ScopeChip({ unitName, unitId }: { unitName?: string | null; unitId: string | null }) {
  const org = unitId === null;
  return (
    <span className="inline-flex items-center gap-1 rounded-md border bg-muted px-1.5 py-0.5 text-xs text-foreground">
      {org ? <Building2Icon className="size-3" aria-hidden /> : <NetworkIcon className="size-3" aria-hidden />}
      {org ? "Organization-wide" : `Unit: ${unitName ?? "unit not visible to you"}`}
    </span>
  );
}

export type TimelineEvent = { key: string; title: React.ReactNode; at: string; detail?: React.ReactNode };

export function Timeline({ events, className }: { events: TimelineEvent[]; className?: string }) {
  return (
    <ol className={cn("relative flex flex-col gap-4 border-l pl-5", className)}>
      {events.map((event) => (
        <li key={event.key} className="relative">
          <span
            aria-hidden
            className="absolute top-1.5 -left-[25px] size-2.5 rounded-full border-2 border-card bg-primary"
          />
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-medium">{event.title}</span>
            <span className="text-xs text-muted-foreground">{event.at}</span>
            {event.detail ? <span className="text-sm text-muted-foreground">{event.detail}</span> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Definition list for record details. */
export function DetailList({ items }: { items: { label: string; value: React.ReactNode }[] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
      {items.map((item) => (
        <div key={item.label} className="flex min-w-0 flex-col gap-0.5">
          <dt className="text-xs font-medium text-muted-foreground">{item.label}</dt>
          <dd className="text-sm break-words">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
