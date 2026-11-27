import Link from "next/link";
import { Suspense } from "react";

import { RefreshSession } from "@/components/session/refresh-session";
import { Skeleton } from "@/components/ui/skeleton";
import { resolveTenant } from "@/server/caller";
import { getPerson } from "@/server/people";

export const instant = false;

export default function PersonPage({
  params,
}: {
  params: Promise<{ orgSlug: string; personId: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-40 w-full" />}>
      <PersonProfile params={params} />
    </Suspense>
  );
}

async function PersonProfile({
  params,
}: {
  params: Promise<{ orgSlug: string; personId: string }>;
}) {
  const { orgSlug, personId } = await params;
  const view = await resolveTenant(orgSlug);
  if (view.kind !== "ready") return null;
  const person = await getPerson(personId);
  if (person.kind === "unauthorized") {
    return <RefreshSession returnTo={`/o/${orgSlug}/people/${personId}`} />;
  }

  return (
    <div className="flex flex-col gap-4">
      <Link
        href={`/o/${orgSlug}/people`}
        className="w-fit text-sm underline-offset-4 hover:underline"
      >
        Back to people
      </Link>
      {person.kind === "ok" ? (
        <>
          <h1 className="text-xl font-medium">{person.value.fullName}</h1>
          <p className="text-sm text-muted-foreground">
            {person.value.phone ?? "No phone recorded"}
          </p>
          <p className="text-sm text-muted-foreground">
            Recorded {person.value.createdAt.slice(0, 10)}
          </p>
        </>
      ) : (
        <p className="text-sm">
          {person.kind === "forbidden"
            ? "You don't have access."
            : person.kind === "not-found"
              ? "This person is not available."
              : "The directory is unavailable."}
        </p>
      )}
    </div>
  );
}
