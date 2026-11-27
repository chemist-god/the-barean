import Link from "next/link";
import { Suspense } from "react";

import { RefreshSession } from "@/components/session/refresh-session";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { holdsOrganizationWide } from "@/lib/navigation";
import { directoryHref, parseDirectoryQuery } from "@/lib/people";
import { resolveTenant } from "@/server/caller";
import { listPeople } from "@/server/people";
import { Skeleton } from "@/components/ui/skeleton";

export const instant = false;

export default function PeoplePage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<{ search?: string | string[]; cursor?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-40 w-full" />}>
      <PeopleDirectory params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function PeopleDirectory({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<{ search?: string | string[]; cursor?: string | string[] }>;
}) {
  const { orgSlug } = await params;
  const raw = await searchParams;
  const view = await resolveTenant(orgSlug);
  if (view.kind !== "ready") return null;
  const query = parseDirectoryQuery(raw);
  const canCreate = holdsOrganizationWide(view.caller, "person.create");

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-medium">People</h1>
          <p className="text-sm text-muted-foreground">
            Search by name before adding someone.
          </p>
        </div>
        {canCreate ? (
          <Button asChild>
            <Link href={`/o/${orgSlug}/people/new`}>Add a person</Link>
          </Button>
        ) : null}
      </div>
      <form action={`/o/${orgSlug}/people`} className="flex max-w-md gap-2">
        <Input
          name="search"
          type="search"
          aria-label="Search by name"
          maxLength={100}
          defaultValue={query.ok ? query.search : firstText(raw.search)}
        />
        <Button type="submit" variant="outline">
          Search
        </Button>
      </form>
      {query.ok ? (
        <PeopleResults orgSlug={orgSlug} query={query} />
      ) : (
        <p className="text-sm text-muted-foreground">{query.message}</p>
      )}
    </div>
  );
}

async function PeopleResults({
  orgSlug,
  query,
}: {
  orgSlug: string;
  query: { search?: string; cursor?: string };
}) {
  const page = await listPeople(query);
  if (page.kind === "unauthorized") {
    return <RefreshSession returnTo={directoryHref(orgSlug, query)} />;
  }
  if (page.kind === "forbidden") {
    return <p className="text-sm">You don&apos;t have access.</p>;
  }
  if (page.kind !== "ok") {
    return (
      <p className="text-sm text-muted-foreground">
        {page.kind === "invalid"
          ? "This page link is not valid."
          : "The directory is unavailable."}
      </p>
    );
  }
  if (page.value.items.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        {query.search ? "No one with that name is recorded." : "No people are recorded yet."}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col gap-2">
        {page.value.items.map((person) => (
          <li key={person.id}>
            <Link
              href={`/o/${orgSlug}/people/${person.id}`}
              className="text-sm underline-offset-4 hover:underline"
            >
              {person.fullName}
            </Link>
            {person.phone ? (
              <span className="text-sm text-muted-foreground"> · {person.phone}</span>
            ) : null}
          </li>
        ))}
      </ul>
      {page.value.nextCursor ? (
        <Button variant="outline" className="w-fit" asChild>
          <Link
            href={directoryHref(orgSlug, {
              search: query.search,
              cursor: page.value.nextCursor,
            })}
          >
            Next
          </Link>
        </Button>
      ) : null}
    </div>
  );
}

function firstText(value: string | string[] | undefined): string {
  const item = Array.isArray(value) ? value[0] : value;
  return item ?? "";
}
