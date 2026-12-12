"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { PlusIcon, SearchIcon, UsersIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useLayoutEffect, useState } from "react";

import { EmptyState } from "@/components/patterns/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCount, formatDate } from "@/lib/format";
import { normalizeSearch, tenantKey } from "@/lib/tenant-key";

import { useDebounced } from "../use-people-search";
import { PeopleTable, type PersonRow } from "./people-table";

type Hit = { id: string; fullName: string; phone: string | null; createdAt: string };
type Page = { items: Hit[]; nextCursor: string | null };

type Paging = {
  limit: number;
  cursors: (string | null)[];
  pageIndex: number;
  forTerm: string;
};

type Memory = Paging & { input: string; scrollY: number };

const directoryMemory = new Map<string, Memory>();
const PAGE_SIZES = [10, 25, 50, 100] as const;

function memoryKey(organizationId: string, sessionId: string) {
  return `${organizationId}:${sessionId}`;
}

/**
 * Name search and cursor pages for one organization. State is kept in memory
 * for this tab so opening a profile and coming back restores the directory.
 * The search term is not written to the URL.
 */
export function PeopleDirectory({
  scope,
  initial,
  total,
  addPersonHref,
  canOpenMembership,
}: {
  scope: { orgSlug: string; organizationId: string; sessionId: string };
  initial: Page;
  /** Unfiltered directory size from the summary, when the caller may see it. */
  total: number | null;
  addPersonHref?: string;
  canOpenMembership: boolean;
}) {
  const key = memoryKey(scope.organizationId, scope.sessionId);
  const saved = directoryMemory.get(key);
  const [input, setInput] = useState(saved?.input ?? "");
  const [paging, setPaging] = useState<Paging>(() => ({
    limit: saved?.limit ?? 25,
    cursors: saved?.cursors?.length ? saved.cursors : [null],
    pageIndex: saved?.pageIndex ?? 0,
    forTerm: normalizeSearch(saved?.input ?? "") ?? "",
  }));
  const debounced = useDebounced(input, 300);
  const term = normalizeSearch(debounced);
  const tooShort = debounced.trim().length > 0 && term === null;
  const termKey = term ?? "";

  if (paging.forTerm !== termKey) {
    setPaging((current) => ({ ...current, cursors: [null], pageIndex: 0, forTerm: termKey }));
  }

  const cursor = paging.cursors[paging.pageIndex] ?? null;
  const firstServerPage = term === null && paging.limit === 25 && paging.pageIndex === 0 && cursor === null;

  const query = useQuery({
    queryKey: tenantKey(scope.organizationId, scope.sessionId, "people-directory", termKey, String(paging.limit), cursor ?? ""),
    enabled: !tooShort,
    placeholderData: keepPreviousData,
    initialData: firstServerPage ? initial : undefined,
    queryFn: async ({ signal }) => {
      const params = new URLSearchParams({ limit: String(paging.limit) });
      if (term) params.set("search", term);
      if (cursor) params.set("cursor", cursor);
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
        throw Object.assign(new Error(body.kind ?? "unavailable"), {
          correlationId: body.correlationId ?? null,
        });
      }
      return { items: body.items ?? [], nextCursor: body.nextCursor ?? null };
    },
  });

  useEffect(() => {
    directoryMemory.set(key, {
      input,
      limit: paging.limit,
      cursors: paging.cursors,
      pageIndex: paging.pageIndex,
      forTerm: paging.forTerm,
      scrollY: directoryMemory.get(key)?.scrollY ?? 0,
    });
  }, [key, input, paging]);

  useLayoutEffect(() => {
    const y = directoryMemory.get(key)?.scrollY ?? 0;
    if (y > 0) window.scrollTo(0, y);
  }, [key]);

  useEffect(() => {
    const onScroll = () => {
      const current = directoryMemory.get(key);
      if (current) current.scrollY = window.scrollY;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [key]);

  const page = query.data;
  const rows: PersonRow[] = (page?.items ?? []).map((person) => ({
    id: person.id,
    fullName: person.fullName,
    phone: person.phone,
    added: formatDate(person.createdAt),
    addedAt: person.createdAt,
  }));
  const updating = query.isFetching && query.isPlaceholderData;
  const start = rows.length === 0 ? 0 : paging.pageIndex * paging.limit + 1;
  const end = rows.length === 0 ? 0 : start + rows.length - 1;
  const failure = query.error as (Error & { correlationId?: string | null }) | null;

  function goNext() {
    const nextCursor = query.data?.nextCursor;
    if (!nextCursor || query.isPlaceholderData) return;
    setPaging((current) => {
      const cursors = current.cursors.slice(0, current.pageIndex + 1);
      cursors.push(nextCursor);
      return { ...current, cursors, pageIndex: current.pageIndex + 1 };
    });
  }

  const range = updating
    ? "Updating…"
    : rows.length === 0
      ? "No people on this page"
      : total !== null && !term
        ? `Showing ${formatCount(start)}–${formatCount(end)} of ${formatCount(total)}`
        : `Showing ${formatCount(start)}–${formatCount(end)}`;

  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-3">
          <h1 className="flex min-w-0 items-baseline gap-2 font-heading text-[1.375rem] leading-7 font-semibold tracking-tight text-foreground lg:text-[1.625rem] lg:leading-8">
            People
            {total !== null && !term ? (
              <span className="text-xs font-medium text-muted-foreground tabular-nums">{formatCount(total)}</span>
            ) : null}
          </h1>
          {addPersonHref ? (
            <Button asChild className="h-11 shrink-0 px-3 lg:h-9">
              <Link href={addPersonHref}>
                <PlusIcon aria-hidden />
                Add person
              </Link>
            </Button>
          ) : null}
        </div>
        <p className="text-sm text-muted-foreground">Manage everyone recorded in your organization.</p>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div role="search" className="relative w-full sm:max-w-md">
          <label htmlFor="people-search" className="sr-only">
            Search people directory
          </label>
          <SearchIcon
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            id="people-search"
            type="search"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape" && input) {
                event.preventDefault();
                setInput("");
              }
            }}
            maxLength={100}
            placeholder="Search people by name…"
            autoComplete="off"
            className="h-10 bg-card pr-10 pl-9 dark:bg-card [&::-webkit-search-cancel-button]:appearance-none"
          />
          {input ? (
            <button
              type="button"
              className="absolute top-1/2 right-1.5 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
              aria-label="Clear search"
              onClick={() => setInput("")}
            >
              <XIcon className="size-4" aria-hidden />
            </button>
          ) : null}
        </div>
        <p className="text-xs font-medium text-muted-foreground">Sorted by name</p>
      </div>
      <p className="sr-only" aria-live="polite">
        {tooShort ? "Type at least two letters." : updating ? "Updating people." : ""}
      </p>
      {tooShort ? <p className="text-xs text-muted-foreground">Type at least two letters.</p> : null}

      {failure ? (
        <div role="alert" className="rounded-xl border bg-card px-4 py-8 text-center">
          <h2 className="text-base font-semibold">
            {failure.message === "forbidden" ? "You don't have access to people." : "Couldn't load people"}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {failure.message === "forbidden"
              ? "Your account cannot open this directory."
              : "The directory didn't respond. You can try again."}
          </p>
          {failure.message !== "forbidden" ? (
            <Button className="mt-4" variant="outline" onClick={() => void query.refetch()}>
              Try again
            </Button>
          ) : null}
        </div>
      ) : query.isPending && !tooShort ? (
        <DirectorySkeleton />
      ) : rows.length === 0 && !updating ? (
        term ? (
          <EmptyState titleAs="h2" title="No people found" action={<Button variant="outline" onClick={() => setInput("")}>Clear search</Button>}>
            Try another name.
          </EmptyState>
        ) : (
          <EmptyState
            icon={UsersIcon}
            titleAs="h2"
            title="No people yet"
            action={
              addPersonHref ? (
                <Button asChild>
                  <Link href={addPersonHref}>Add person</Link>
                </Button>
              ) : undefined
            }
          >
            Add the first person to your organization&apos;s directory.
          </EmptyState>
        )
      ) : (
        <div className={updating ? "rounded-xl border bg-card opacity-80" : "rounded-xl border bg-card"}>
          <PeopleTable orgSlug={scope.orgSlug} rows={rows} canOpenMembership={canOpenMembership} />
          <div className="flex flex-col gap-3 border-t px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {range}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                Rows
                <select
                  value={paging.limit}
                  aria-label="Rows per page"
                  className="h-9 rounded-lg border bg-card px-2 text-sm text-foreground"
                  onChange={(event) => {
                    const limit = Number(event.target.value);
                    setPaging((current) => ({ ...current, limit, cursors: [null], pageIndex: 0 }));
                  }}
                >
                  {PAGE_SIZES.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </label>
              <Button
                variant="outline"
                size="sm"
                className="h-9"
                disabled={paging.pageIndex === 0 || updating}
                onClick={() => setPaging((current) => ({ ...current, pageIndex: current.pageIndex - 1 }))}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-9"
                disabled={!page?.nextCursor || updating}
                onClick={goNext}
              >
                Next
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function DirectorySkeleton() {
  return (
    <div className="rounded-xl border bg-card" role="status" aria-label="Loading people">
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className="flex items-center gap-3 border-b px-4 py-3 last:border-b-0">
          <Skeleton className="size-8 rounded-full" />
          <Skeleton className="h-4 w-40" />
          <Skeleton className="ml-auto hidden h-4 w-28 sm:block" />
        </div>
      ))}
    </div>
  );
}
