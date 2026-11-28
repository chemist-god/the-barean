import { ArrowRightIcon, HourglassIcon, LockIcon, type LucideIcon } from "lucide-react";
import Link from "next/link";

import { formatCount } from "@/lib/format";

export type SummaryValue =
  | { state: "value"; value: number; context: string }
  | { state: "forbidden" }
  | { state: "pending"; reason: string }
  | { state: "unavailable" };

/**
 * Label / value / context / action (DS-005). Unavailable data says so;
 * it never shows a zero it does not know.
 */
export function SummaryCard({
  label,
  icon: Icon,
  summary,
  href,
  linkLabel,
}: {
  label: string;
  icon: LucideIcon;
  summary: SummaryValue;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-subtle sm:min-h-36 sm:p-5">
      <div className="flex items-center gap-2.5">
        <span className="flex size-9 items-center justify-center rounded-lg bg-accent text-accent-foreground">
          <Icon className="size-4.5" aria-hidden />
        </span>
        <h2 className="text-sm font-medium text-muted-foreground">{label}</h2>
      </div>
      {summary.state === "value" ? (
        <div className="flex flex-col gap-0.5">
          <p className="font-heading text-3xl font-semibold tabular-nums">{formatCount(summary.value)}</p>
          <p className="text-xs text-muted-foreground">{summary.context}</p>
        </div>
      ) : (
        <div className="flex items-start gap-2 text-sm text-muted-foreground">
          {summary.state === "forbidden" ? (
            <LockIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
          ) : (
            <HourglassIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
          )}
          <p>
            <span className="font-medium text-foreground">Not available</span>
            <span className="block text-xs">
              {summary.state === "forbidden"
                ? "Your access does not include this."
                : summary.state === "pending"
                  ? summary.reason
                  : "The service did not answer."}
            </span>
          </p>
        </div>
      )}
      {href && linkLabel ? (
        <Link
          href={href}
          className="mt-auto inline-flex w-fit items-center gap-1 rounded-md text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          {linkLabel}
          <ArrowRightIcon className="size-3.5" aria-hidden />
        </Link>
      ) : null}
    </div>
  );
}
