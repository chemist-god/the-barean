"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { SearchIcon, UsersIcon } from "lucide-react";
import { useState } from "react";

import { FormError } from "@/components/patterns/form-error";
import { EmptyState } from "@/components/patterns/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { formatDate } from "@/lib/format";
import { normalizeSearch, tenantKey } from "@/lib/tenant-key";

import { useDebounced } from "../use-people-search";
import { PeopleTable } from "./people-table";

type Hit = { id: string; fullName: string; phone: string | null; createdAt: string };
type Page = { items: Hit[]; nextCursor: string | null };

/**
 * Directory with server search and cursor paging. The search term lives in
 * component and query state only, never in the URL or browser history
 * (DS-007). Cached per organization + session + term.
 */
export function PeopleDirectory({
  scope,
  initial,
}: {
  scope: { orgSlug: string; organizationId: string; sessionId: string };
  initial: Page;
}) {
  const [input, setInput] = useState("");
  const debounced = useDebounced(input, 250);
  const term = normalizeSearch(debounced);
  const tooShort = debounced.trim().length > 0 && term === null;

  const query = useInfiniteQuery({
    queryKey: tenantKey(scope.organizationId, scope.sessionId, "people-directory", term ?? ""),
    initialPageParam: null as string | null,
    ...(term === null ? { initialData: { pages: [initial], pageParams: [null] } } : {}),
    getNextPageParam: (last: Page) => last.nextCursor,
    enabled: !tooShort,
    queryFn: async ({ pageParam, signal }) => {
      const params = new URLSearchParams({ limit: "25" });
      if (term) params.set("search", term);
      if (pageParam) params.set("cursor", pageParam);
      const response = await fetch(`/api/o/${scope.orgSlug}/people?${params.toString()}`, {
        signal,
        credentials: "same-origin",
        cache: "no-store",
      });
      const body = (await response.json().catch(() => ({}))) as Partial<Page> & {
        kind?: string;
        correlationId?: string | null;
      };
      if (!response.ok) {
        throw Object.assign(new Error(body.kind ?? "unavailable"), { correlationId: body.correlationId ?? null });
      }
      return { items: body.items ?? [], nextCursor: body.nextCursor ?? null };
    },
  });

  const rows = (query.data?.pages ?? []).flatMap((page) => page.items);

  return (
    <div className="flex flex-col gap-4">
      <div role="search" className="flex max-w-xl flex-col gap-1.5">
        <label htmlFor="people-search" className="sr-only">
          Search people by name
        </label>
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            id="people-search"
            type="search"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            maxLength={100}
            placeholder="Search by name"
            className="pl-9"
            autoComplete="off"
          />
        </div>
        <p className="min-h-5 text-xs text-muted-foreground" aria-live="polite">
          {tooShort ? "Type at least two letters." : query.isFetching ? "Searching…" : ""}
        </p>
      </div>

      {query.error ? (
        <FormError
          message={query.error.message === "forbidden" ? "You don't have access to people." : "People could not be loaded right now."}
          correlationId={(query.error as Error & { correlationId?: string | null }).correlationId ?? null}
        />
      ) : query.isPending && !tooShort ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
          <Spinner /> Loading people…
        </p>
      ) : rows.length === 0 ? (
        term ? (
          <EmptyState title="No one matches that name">Check the spelling, or search for part of the name.</EmptyState>
        ) : (
          <EmptyState icon={UsersIcon} title="No people recorded yet" />
        )
      ) : (
        <>
          <PeopleTable
            orgSlug={scope.orgSlug}
            rows={rows.map((person) => ({
              id: person.id,
              fullName: person.fullName,
              phone: person.phone,
              added: formatDate(person.createdAt),
            }))}
          />
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground" aria-live="polite">
              Showing {rows.length} {rows.length === 1 ? "person" : "people"}
              {term ? " matching your search" : ""}.
            </p>
            {query.hasNextPage ? (
              <Button variant="outline" onClick={() => query.fetchNextPage()} disabled={query.isFetchingNextPage}>
                {query.isFetchingNextPage ? <Spinner /> : null}
                Load more
              </Button>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}
