import { randomUUID } from "node:crypto";
import Link from "next/link";
import { Suspense } from "react";

import { CreatePersonForm } from "@/components/people/create-person-form";
import { RefreshSession } from "@/components/session/refresh-session";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { holdsOrganizationWide } from "@/lib/navigation";
import { parseDirectoryQuery } from "@/lib/people";
import { resolveTenant } from "@/server/caller";
import { listPeople } from "@/server/people";

export const instant = false;

export default function NewPersonPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<{ search?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-40 w-full" />}>
      <NewPerson params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function NewPerson({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<{ search?: string | string[] }>;
}) {
  const { orgSlug } = await params;
  const raw = await searchParams;
  const view = await resolveTenant(orgSlug);
  if (view.kind !== "ready") return null;
  if (!holdsOrganizationWide(view.caller, "person.create")) {
    return <p className="text-sm">You don&apos;t have access.</p>;
  }

  const query = parseDirectoryQuery({ search: raw.search });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-medium">Add a person</h1>
        <p className="text-sm text-muted-foreground">
          Search first, then record someone only if they are not already here.
        </p>
      </div>
      <form action={`/o/${orgSlug}/people/new`} className="flex max-w-md gap-2">
        <Input
          name="search"
          type="search"
          aria-label="Search existing people"
          required
          maxLength={100}
          defaultValue={query.ok ? query.search : ""}
        />
        <Button type="submit" variant="outline">
          Search
        </Button>
      </form>
      <Link
        href={`/o/${orgSlug}/people`}
        className="w-fit text-sm underline-offset-4 hover:underline"
      >
        Back to people
      </Link>
      {!query.ok ? <p className="text-sm text-muted-foreground">{query.message}</p> : null}
      {query.ok && query.search ? (
        <SearchThenCreate orgSlug={orgSlug} search={query.search} />
      ) : null}
    </div>
  );
}

async function SearchThenCreate({
  orgSlug,
  search,
}: {
  orgSlug: string;
  search: string;
}) {
  const page = await listPeople({ search });
  if (page.kind === "unauthorized") {
    return (
      <RefreshSession
        returnTo={`/o/${orgSlug}/people/new?search=${encodeURIComponent(search)}`}
      />
    );
  }
  if (page.kind === "forbidden") {
    return <p className="text-sm">You don&apos;t have access.</p>;
  }
  if (page.kind !== "ok") {
    return <p className="text-sm text-muted-foreground">The directory is unavailable.</p>;
  }

  return (
    <div className="flex flex-col gap-6">
      {page.value.items.length === 0 ? (
        <p className="text-sm text-muted-foreground">No one with that name is recorded.</p>
      ) : (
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
      )}
      <CreatePersonForm
        orgSlug={orgSlug}
        fullName={search}
        idempotencyKey={randomUUID()}
      />
    </div>
  );
}
