import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { resolveTenant } from "@/server/caller";

export const instant = false;

export default function HomePage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-24 w-full" />}>
      <CallerHome params={params} />
    </Suspense>
  );
}

async function CallerHome({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  const view = await resolveTenant(orgSlug);
  if (view.kind !== "ready") return null;
  const { caller } = view;

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-medium">Home</h1>
      <p className="text-sm text-muted-foreground">
        {caller.grants.length} grants · {caller.assignments.length} assignments
      </p>
      {caller.grants.length === 0 && caller.assignments.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nothing is assigned to you yet.</p>
      ) : null}
      {caller.assignments.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {caller.assignments.map((assignment) => (
            <li key={assignment.id} className="text-sm">
              {assignment.title}
              <span className="text-muted-foreground"> · {assignment.unitName}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
