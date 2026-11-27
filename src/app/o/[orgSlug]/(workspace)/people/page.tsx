import { ChevronLeftIcon, ChevronRightIcon, PlusIcon, SearchIcon, UsersIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ApiFailureState } from "@/components/patterns/api-failure";
import { FormError } from "@/components/patterns/form-error";
import { PageBody } from "@/components/patterns/page-body";
import { PageHeader } from "@/components/patterns/page-header";
import { EmptyState } from "@/components/patterns/states";
import { pageTenant } from "@/components/shells/tenant-gate";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { listPeople } from "@/features/people/api";
import { PeopleTable } from "@/features/people/components/people-table";
import { directoryHref, parseDirectoryQuery } from "@/features/people/schemas";
import { formatDate } from "@/lib/format";
import { can } from "@/server/shell-context";

export const metadata: Metadata = { title: "People" };

export default async function PeoplePage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<{ search?: string | string[]; cursor?: string | string[] }>;
}) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  const { caller, orgSlug } = result.tenant;
  const query = parseDirectoryQuery(await searchParams);
  const canCreate = can(caller, "person.create");

  const header = (
    <PageHeader
      title="People"
      description="Everyone recorded in your organization. Search by name."
      actions={
        canCreate ? (
          <Button asChild>
            <Link href={`/o/${orgSlug}/people/new`}>
              <PlusIcon aria-hidden /> Add person
            </Link>
          </Button>
        ) : null
      }
    />
  );

  if (!query.ok) {
    return (
      <PageBody>
        {header}
        <SearchForm orgSlug={orgSlug} />
        <FormError message={query.message} />
      </PageBody>
    );
  }

  const page = await listPeople({ search: query.search, cursor: query.cursor });

  return (
    <PageBody>
      {header}
      <SearchForm orgSlug={orgSlug} search={query.search} />
      {!page.ok ? (
        <ApiFailureState failure={page} />
      ) : page.data.items.length === 0 ? (
        query.search ? (
          <EmptyState
            title={`No one matches “${query.search}”`}
            action={
              canCreate ? (
                <Button asChild variant="outline">
                  <Link href={`/o/${orgSlug}/people/new`}>Add a person</Link>
                </Button>
              ) : null
            }
          >
            Check the spelling, or search for part of the name.
          </EmptyState>
        ) : (
          <EmptyState icon={UsersIcon} title="No people recorded yet">
            {canCreate ? "Add the first person to get started." : "People will appear here once they are recorded."}
          </EmptyState>
        )
      ) : (
        <>
          <PeopleTable
            orgSlug={orgSlug}
            rows={page.data.items.map((person) => ({
              id: person.id,
              fullName: person.fullName,
              phone: person.phone,
              added: formatDate(person.createdAt),
            }))}
          />
          <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">
              Showing {page.data.items.length} {page.data.items.length === 1 ? "person" : "people"}
              {query.search ? ` matching “${query.search}”` : ""}
              {query.cursor ? " on this page" : ""}.
            </p>
            <div className="flex gap-2">
              {query.cursor ? (
                <Button asChild variant="outline" size="sm">
                  <Link href={directoryHref(orgSlug, { search: query.search })}>
                    <ChevronLeftIcon aria-hidden /> First page
                  </Link>
                </Button>
              ) : null}
              {page.data.nextCursor ? (
                <Button asChild variant="outline" size="sm">
                  <Link href={directoryHref(orgSlug, { search: query.search, cursor: page.data.nextCursor })}>
                    Next page <ChevronRightIcon aria-hidden />
                  </Link>
                </Button>
              ) : null}
            </div>
          </nav>
        </>
      )}
    </PageBody>
  );
}

function SearchForm({ orgSlug, search }: { orgSlug: string; search?: string }) {
  return (
    <form role="search" action={`/o/${orgSlug}/people`} method="get" className="flex max-w-xl gap-2">
      <label htmlFor="people-search" className="sr-only">
        Search people by name
      </label>
      <div className="relative flex-1">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input
          id="people-search"
          name="search"
          type="search"
          defaultValue={search}
          maxLength={100}
          placeholder="Search by name"
          className="pl-9"
          autoComplete="off"
        />
      </div>
      <Button type="submit" variant="secondary">
        Search
      </Button>
    </form>
  );
}
