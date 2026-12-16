"use client";

import { usePathname, useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";

import { ViewOptions } from "@/components/patterns/view-switch";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

import { activeFilterCount, filtersQuery, type DirectoryFilters } from "../schemas";
import { ScopeFilters, type ScopeOptions } from "./scope-filters";

const PERIODS = [6, 12, 24] as const;

/**
 * Filter row for a server-rendered page: the filters live in the URL (unit,
 * role, gender and age group are not personal data), the page re-renders on
 * the server, and the current figures stay visible, marked busy, until the
 * new ones arrive.
 */
export function FilterScope({
  filters,
  options,
  months,
  children,
}: {
  filters: DirectoryFilters;
  options: ScopeOptions;
  /** Trend period in months, when the page shows a trend. */
  months?: number;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [shown, setShown] = useOptimistic(filters);
  const [shownMonths, setShownMonths] = useOptimistic(months);

  const go = (next: DirectoryFilters, nextMonths = shownMonths) => {
    startTransition(() => {
      setShown(next);
      setShownMonths(nextMonths);
      const query = filtersQuery(next, {
        months: nextMonths && nextMonths !== 12 ? String(nextMonths) : undefined,
      });
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    });
  };

  const count = activeFilterCount(shown);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-2 sm:flex-wrap">
          <ScopeFilters value={shown} options={options} onChange={(next) => go(next)} className="min-w-0 flex-1 sm:flex-none" />
          {count > 0 ? (
            <Button type="button" variant="ghost" size="sm" onClick={() => go({})} className="text-muted-foreground">
              Clear {count > 1 ? "all" : ""}
            </Button>
          ) : null}
          <span className={cn("inline-flex size-5 items-center justify-center", !pending && "invisible")} aria-hidden={!pending}>
            <Spinner className="size-4 text-muted-foreground" />
            <span className="sr-only">{pending ? "Updating figures" : ""}</span>
          </span>
        </div>
        {shownMonths !== undefined ? (
          <ViewOptions
            label="Trend period"
            value={shownMonths}
            options={PERIODS.map((p) => ({ value: p, label: `${p} months` }))}
            onChange={(p) => go(shown, p)}
            className="shrink-0"
          />
        ) : null}
      </div>
      <div aria-busy={pending} className={cn("flex flex-col gap-4 transition-opacity duration-150 lg:gap-5", pending && "opacity-60")}>
        {children}
      </div>
    </div>
  );
}
