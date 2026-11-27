import { Skeleton } from "@/components/ui/skeleton";

import { PageBody } from "./page-body";

/** Skeletons that match the final layouts (DS-005), with a status for AT. */
export function PageSkeleton({ variant = "list" }: { variant?: "list" | "home" | "detail" | "form" }) {
  return (
    <PageBody width={variant === "form" ? "form" : "wide"}>
      <span role="status" className="sr-only">
        Loading…
      </span>
      {variant === "home" ? (
        <div>
          <Skeleton className="h-44 w-full rounded-xl" />
          <div className="-mt-14 grid grid-cols-1 gap-4 px-3 sm:grid-cols-2 sm:px-5 xl:grid-cols-4">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-36 rounded-xl border-4 border-background" />
            ))}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
      )}
      {variant === "detail" ? <Skeleton className="h-10 w-full max-w-xl" /> : null}
      {variant === "form" ? (
        <Skeleton className="h-72 w-full rounded-xl" />
      ) : (
        <div className="flex flex-col gap-3 rounded-xl border bg-card p-4">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="flex items-center gap-4">
              <Skeleton className="h-4 flex-1" />
              <Skeleton className="hidden h-4 w-32 sm:block" />
              <Skeleton className="hidden h-4 w-24 md:block" />
            </div>
          ))}
        </div>
      )}
    </PageBody>
  );
}
