import { ChevronRightIcon, HourglassIcon, LockIcon, type LucideIcon } from "lucide-react";
import Link from "next/link";

import { formatCount } from "@/lib/format";
import { cn } from "@/lib/utils";

export type SummaryValue =
  | { state: "value"; value: number; context: string }
  | { state: "forbidden" }
  | { state: "pending"; reason: string }
  | { state: "unavailable" };

/**
 * Solid metric card. The footer action is the only control, so the card
 * never nests a link inside a link. Unknown figures are not shown as zero.
 */
export function SummaryCard({
  label,
  icon: Icon,
  summary,
  href,
  action,
  signal = false,
  className,
}: {
  label: string;
  icon: LucideIcon;
  summary: SummaryValue;
  href?: string;
  action?: string;
  /** Amber treatment when the figure is actionable work, never for a normal zero. */
  signal?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex h-full min-h-[7.25rem] min-w-0 flex-col rounded-[14px] border bg-card p-3.5 text-left lg:min-h-[154px] lg:p-4",
        signal && summary.state === "value" && "border-warning/50",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[13px] leading-5 font-medium text-muted-foreground">{label}</h2>
        <Icon className={cn("size-4 shrink-0", signal ? "text-warning" : "text-muted-foreground")} aria-hidden />
      </div>
      {summary.state === "value" ? (
        <div className="mt-3 flex flex-col gap-1">
          <p className="font-heading text-[1.75rem] leading-none font-semibold tabular-nums lg:text-[2rem]">
            {formatCount(summary.value)}
          </p>
          {summary.context ? (
            <p className="text-xs leading-4 text-muted-foreground lg:text-[13px] lg:leading-5">{summary.context}</p>
          ) : null}
        </div>
      ) : (
        <div className="mt-3 flex items-start gap-2 text-sm text-muted-foreground">
          {summary.state === "forbidden" ? (
            <LockIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
          ) : (
            <HourglassIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
          )}
          <p>
            <span className="font-medium text-foreground">Not available</span>
            <span className="block text-xs leading-4">
              {summary.state === "forbidden"
                ? "Your access does not include this."
                : summary.state === "pending"
                  ? summary.reason
                  : "The service did not answer."}
            </span>
          </p>
        </div>
      )}
      {href && action ? (
        <div className="mt-auto border-t pt-2.5">
          <Link
            href={href}
            className={cn(
              "inline-flex items-center gap-1 text-[13px] font-medium",
              signal ? "text-warning" : "text-primary",
            )}
          >
            {action}
            <ChevronRightIcon className="size-3.5" aria-hidden />
          </Link>
        </div>
      ) : null}
    </div>
  );
}
