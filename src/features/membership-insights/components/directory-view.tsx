"use client";

import { keepPreviousData, useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDownUpIcon,
  FileUpIcon,
  MessageSquareTextIcon,
  PlusIcon,
  SearchIcon,
  UserPlusIcon,
  UsersIcon,
  XIcon,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/patterns/confirm-dialog";
import { EmptyState } from "@/components/patterns/states";
import { StatusBadge } from "@/components/patterns/status-badge";
import { handleFailure, newIdempotencyKey } from "@/components/patterns/use-server-action";
import { ViewOptions } from "@/components/patterns/view-switch";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { failureMessage } from "@/lib/action-result";
import { formatCount } from "@/lib/format";
import { tenantKey } from "@/lib/tenant-key";
import { cn } from "@/lib/utils";

import { bulkRegisterAction } from "../actions";
import {
  activeFilterCount,
  filtersQuery,
  withQuery,
  type DirectoryColumns,
  type DirectoryEntry,
  type DirectoryFilters,
  type DirectoryPage,
  type MembershipFilter,
  type SavedView,
} from "../schemas";
import { ExportMenu } from "./export-menu";
import { SavedViews } from "./saved-views";
import { ScopeFilters, type ScopeOptions } from "./scope-filters";
import { ViewSwitch } from "@/features/member-map/components/view-switch";
import { mapQuery } from "@/features/member-map/schemas";

type Scope = { orgSlug: string; organizationId: string; sessionId: string };

const MEMBERSHIP_TABS: { value: MembershipFilter; label: string }[] = [
  { value: "ANY", label: "Everyone" },
  { value: "ACTIVE", label: "Members" },
  { value: "PENDING", label: "Awaiting approval" },
  { value: "INACTIVE", label: "Ended" },
  { value: "NOT_MEMBER", label: "Not members" },
];

const SORTS = [
  { value: "name", label: "Name" },
  { value: "memberCode", label: "Member number" },
  { value: "recent", label: "Recently added" },
] as const;

class DirectoryFailure extends Error {
  constructor(
    readonly kind: string,
    readonly code: string | null,
  ) {
    super(kind);
  }
}

function useDebounced<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

/**
 * Everyone on record, with membership, units, roles and age group as the
 * caller may see them. Filters live in the URL (not names or contact
 * details: the search term stays in memory). Pages load by cursor through
 * the BFF; a newer query cancels the stale one.
 */
export function DirectoryView({
  scope,
  initialFilters,
  initialPage,
  options,
  views,
  can,
  hrefs,
}: {
  scope: Scope;
  initialFilters: DirectoryFilters;
  initialPage: DirectoryPage;
  options: ScopeOptions;
  views: SavedView[] | null;
  can: { register: boolean; export: boolean; readMembership: boolean };
  hrefs: { addPerson?: string; import?: string; map?: string; message?: string };
}) {
  const queryClient = useQueryClient();
  const { search: initialSearch, ...initialRest } = initialFilters;
  const [filters, setFilters] = useState<DirectoryFilters>(initialRest);
  const [input, setInput] = useState(initialSearch ?? "");
  const debounced = useDebounced(input.trim(), 300);
  const search = debounced.length > 0 ? debounced.slice(0, 100) : undefined;
  const effective: DirectoryFilters = useMemo(() => ({ ...filters, search }), [filters, search]);
  const effectiveKey = filtersQuery(effective);
  const initialKey = filtersQuery(initialFilters);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const registerKey = useRef(newIdempotencyKey());

  // Non-personal filters mirror into the URL so a view can be bookmarked or shared.
  useEffect(() => {
    const query = filtersQuery(filters);
    const next = query ? `${window.location.pathname}?${query}` : window.location.pathname;
    if (next !== window.location.pathname + window.location.search) window.history.replaceState(null, "", next);
  }, [filters]);

  // Selection belongs to one result set.
  const [selectionKey, setSelectionKey] = useState(effectiveKey);
  if (selectionKey !== effectiveKey) {
    setSelectionKey(effectiveKey);
    setSelected(new Set());
  }

  const query = useInfiniteQuery<DirectoryPage, DirectoryFailure>({
    queryKey: tenantKey(scope.organizationId, scope.sessionId, "directory", effectiveKey),
    initialPageParam: "",
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    placeholderData: keepPreviousData,
    initialData: effectiveKey === initialKey ? { pages: [initialPage], pageParams: [""] } : undefined,
    queryFn: async ({ pageParam, signal }) => {
      const params = filtersQuery(effective, { limit: "50", cursor: (pageParam as string) || undefined });
      const response = await fetch(`/api/o/${scope.orgSlug}/directory${params ? `?${params}` : ""}`, {
        signal,
        credentials: "same-origin",
        cache: "no-store",
      });
      const body = (await response.json().catch(() => ({}))) as DirectoryPage & { kind?: string; code?: string | null };
      if (!response.ok) throw new DirectoryFailure(body.kind ?? "unavailable", body.code ?? null);
      return body;
    },
  });

  const pages = query.data?.pages ?? [];
  const rows = pages.flatMap((p) => p.items);
  const columns: DirectoryColumns = pages[0]?.columns ?? initialPage.columns;
  const total = pages[0]?.total ?? null;
  const updating = query.isFetching && query.isPlaceholderData;
  const failure = query.error;

  useEffect(() => {
    if (failure && (failure.kind === "unauthenticated" || failure.kind === "session-inactive")) {
      handleFailure({ ok: false, kind: failure.kind, code: null, correlationId: null, message: "" }, () => undefined);
    }
  }, [failure]);

  const membership = filters.membership ?? "ANY";
  // Selecting is for registering, so it appears only in views where every row can be registered.
  const selecting = can.register && columns.membership && (membership === "NOT_MEMBER" || membership === "INACTIVE");
  const allSelected = rows.length > 0 && rows.slice(0, 100).every((r) => selected.has(r.personId));
  const setMembership = (value: MembershipFilter) =>
    setFilters((current) => {
      const next = { ...current };
      if (value === "ANY") delete next.membership;
      else next.membership = value;
      return next;
    });

  const heading = (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
        <h1 className="flex min-w-0 items-baseline gap-2 font-heading text-[1.375rem] leading-7 font-semibold tracking-tight text-foreground sm:text-[1.75rem] sm:leading-9">
          Directory
          {total !== null ? (
            <span className="text-sm font-medium text-muted-foreground tabular-nums">
              {formatCount(total)}
              <span className="sr-only"> {total === 1 ? "person" : "people"} match</span>
            </span>
          ) : null}
        </h1>
        <div className="flex max-w-full flex-wrap items-center gap-1 sm:justify-end">
          {hrefs.map ? (
            <ViewSwitch
              current="list"
              listHref={hrefs.map.replace(/\/map$/, "")}
              mapHref={`${hrefs.map}${mapQuery(filters) ? `?${mapQuery(filters)}` : ""}`}
            />
          ) : null}
          {/* A search term stays out of web addresses, so a searched list cannot be carried over. */}
          {hrefs.message && !search ? (
            <Button asChild variant="ghost" className="h-11 px-3 lg:h-9">
              <Link href={withQuery(hrefs.message, filtersQuery({ ...filters, sort: undefined }))}>
                <MessageSquareTextIcon aria-hidden />
                <span className="max-sm:sr-only">Message</span>
              </Link>
            </Button>
          ) : null}
          {hrefs.import ? (
            <Button asChild variant="ghost" className="h-11 px-3 lg:h-9">
              <Link href={hrefs.import}>
                <FileUpIcon aria-hidden />
                <span className="max-sm:sr-only">Import</span>
              </Link>
            </Button>
          ) : null}
          {can.export ? (
            <ExportMenu
              variant="ghost"
              compact
              href={`/api/o/${scope.orgSlug}/directory/export`}
              body={effective}
              fallbackName="directory"
              noun="people"
            />
          ) : null}
          {hrefs.addPerson ? (
            <Button asChild className="h-11 px-3 lg:h-9">
              <Link href={hrefs.addPerson}>
                <PlusIcon aria-hidden />
                Add person
              </Link>
            </Button>
          ) : null}
        </div>
      </div>
      <p className="text-sm text-muted-foreground">Everyone on record: members, registrations and people who are not members.</p>
    </div>
  );

  return (
    <div className="flex flex-col gap-4 pb-24 lg:gap-5">
      {heading}

      {views ? (
        <SavedViews
          orgSlug={scope.orgSlug}
          views={views}
          current={filters}
          onApply={(next) => {
            const { search: viewSearch, ...rest } = next;
            setFilters(rest);
            setInput(viewSearch ?? "");
          }}
          currentSearch={search}
        />
      ) : null}

      <div className="flex flex-col gap-3 rounded-[14px] border bg-card p-3 sm:p-4">
        <div className="flex flex-col gap-2 md:flex-row md:items-center">
          <div role="search" className="relative min-w-0 flex-1">
            <label htmlFor="directory-search" className="sr-only">
              Search the directory
            </label>
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              id="directory-search"
              type="search"
              value={input}
              maxLength={100}
              autoComplete="off"
              placeholder={can.readMembership ? "Name, phone, email or member number" : "Name, phone or email"}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape" && input) {
                  event.preventDefault();
                  setInput("");
                }
              }}
              className="h-11 bg-muted/40 pr-10 pl-9 lg:h-10"
            />
            {updating || (query.isFetching && !query.isFetchingNextPage && rows.length > 0) ? (
              <Spinner className="absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
            ) : input ? (
              <button
                type="button"
                onClick={() => setInput("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <XIcon className="size-4" aria-hidden />
              </button>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            <ArrowDownUpIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            <Select
              value={filters.sort ?? "name"}
              onValueChange={(value) =>
                setFilters((current) => {
                  const next = { ...current };
                  if (value === "name") delete next.sort;
                  else next.sort = value as DirectoryFilters["sort"];
                  return next;
                })
              }
            >
              <SelectTrigger className="h-11 w-full md:w-44 lg:h-10" aria-label="Sort by">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SORTS.filter((s) => s.value !== "memberCode" || columns.membership).map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {columns.membership ? (
          <ViewOptions label="Membership" value={membership} options={MEMBERSHIP_TABS} onChange={setMembership} />
        ) : null}

        <div className="flex items-center gap-2 border-t pt-3">
          <ScopeFilters value={filters} options={options} onChange={setFilters} className="min-w-0 flex-1 sm:flex-none" />
          {activeFilterCount(filters) > 0 ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="shrink-0 text-muted-foreground"
              onClick={() => setFilters(filters.sort ? { sort: filters.sort } : {})}
            >
              Clear
            </Button>
          ) : null}
        </div>
      </div>

      {selecting && rows.length > 0 && selected.size === 0 ? (
        <p className="text-[13px] text-muted-foreground">Select people to register them as members.</p>
      ) : null}

      <section aria-label="People" aria-busy={updating} className={cn("transition-opacity duration-150", updating && "opacity-60")}>
        {failure && rows.length === 0 ? (
          <EmptyState
            title={failure.kind === "forbidden" ? "You cannot use that filter" : "The directory could not be loaded"}
            action={
              <Button variant="outline" onClick={() => (failure.kind === "forbidden" ? setFilters({}) : query.refetch())}>
                {failure.kind === "forbidden" ? "Clear filters" : "Try again"}
              </Button>
            }
          >
            {failure.kind === "forbidden" ? "Remove the filter and try again." : failureMessage(failure.kind as never, failure.code)}
          </EmptyState>
        ) : query.isPending ? (
          <div className="flex flex-col gap-2 rounded-[14px] border bg-card p-4">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <EmptyState icon={UsersIcon} title={search || activeFilterCount(filters) > 0 ? "No one matches" : "No one is on record yet"}>
            {search || activeFilterCount(filters) > 0 ? "Try a different search or fewer filters." : "Add people one by one or import a file."}
          </EmptyState>
        ) : (
          <div className="overflow-hidden rounded-[14px] border bg-card">
            <DirectoryTable
              orgSlug={scope.orgSlug}
              rows={rows}
              columns={columns}
              selected={selected}
              allSelected={allSelected}
              onToggle={(id) =>
                setSelected((current) => {
                  const next = new Set(current);
                  if (next.has(id)) next.delete(id);
                  else if (next.size < 100) next.add(id);
                  return next;
                })
              }
              onToggleAll={() =>
                setSelected(allSelected ? new Set() : new Set(rows.slice(0, 100).map((r) => r.personId)))
              }
              showSelection={selecting}
            />
            <footer className="flex flex-col items-center gap-2 border-t px-4 py-3 text-sm text-muted-foreground sm:flex-row sm:justify-between">
              <span aria-live="polite">
                {total !== null
                  ? `Showing ${formatCount(rows.length)} of ${formatCount(total)}`
                  : `Showing ${formatCount(rows.length)}`}
              </span>
              {query.hasNextPage ? (
                <Button variant="outline" size="sm" className="text-foreground" onClick={() => query.fetchNextPage()} disabled={query.isFetchingNextPage}>
                  {query.isFetchingNextPage ? <Spinner /> : null}
                  Load 50 more
                </Button>
              ) : null}
            </footer>
          </div>
        )}
      </section>

      {selected.size > 0 ? (
        <div className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 mx-auto flex max-w-xl items-center justify-between gap-3 rounded-full border bg-popover py-2 pr-2 pl-4 shadow-overlay lg:left-[84px]">
          <span className="text-sm font-medium tabular-nums">
            {formatCount(selected.size)} selected
          </span>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" onClick={() => setSelected(new Set())}>
              Clear
            </Button>
            <ConfirmDialog
              trigger={
                <Button size="sm">
                  <UserPlusIcon aria-hidden /> Register as members
                </Button>
              }
              title={`Register ${formatCount(selected.size)} ${selected.size === 1 ? "person" : "people"}?`}
              description={
                <p>
                  Each person gets a membership registration awaiting approval. People who already have an open
                  membership are skipped and listed.
                </p>
              }
              confirmLabel="Register"
              onConfirm={async () => {
                const result = await bulkRegisterAction(scope.orgSlug, [...selected], registerKey.current);
                if (result.ok) {
                  registerKey.current = newIdempotencyKey();
                  setSelected(new Set());
                  const { done, refused } = result.data;
                  if (refused === 0) toast.success(`${formatCount(done)} registered. They are awaiting approval.`);
                  else toast.warning(`${formatCount(done)} registered, ${formatCount(refused)} skipped (already open or not found).`);
                  await queryClient.invalidateQueries({ queryKey: tenantKey(scope.organizationId, scope.sessionId, "directory") });
                } else {
                  handleFailure(result, () => query.refetch());
                }
                return result;
              }}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}

function DirectoryTable({
  orgSlug,
  rows,
  columns,
  selected,
  allSelected,
  onToggle,
  onToggleAll,
  showSelection,
}: {
  orgSlug: string;
  rows: DirectoryEntry[];
  columns: DirectoryColumns;
  selected: Set<string>;
  allSelected: boolean;
  onToggle: (id: string) => void;
  onToggleAll: () => void;
  showSelection: boolean;
}) {
  const template = [
    showSelection ? "2.25rem" : null,
    "minmax(12rem,1.6fr)",
    columns.membership ? "minmax(9.5rem,0.9fr)" : null,
    columns.units ? "minmax(9rem,1.1fr)" : null,
    columns.roles ? "minmax(8rem,1fr)" : null,
    columns.ageGroups ? "minmax(7rem,0.7fr)" : null,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div role="table" aria-label="People in the directory" className="lg:grid" style={{ gridTemplateColumns: template }}>
      <div role="rowgroup" className="col-span-full hidden lg:grid lg:grid-cols-subgrid">
        <div role="row" className="col-span-full grid grid-cols-subgrid items-center gap-x-4 border-b bg-muted/40 px-4 py-2.5 text-xs font-medium text-muted-foreground">
          {showSelection ? (
            <span role="columnheader" className="flex items-center">
              <Checkbox checked={allSelected} onCheckedChange={onToggleAll} aria-label="Select everyone shown" />
            </span>
          ) : null}
          <span role="columnheader">Person</span>
          {columns.membership ? <span role="columnheader">Membership</span> : null}
          {columns.units ? <span role="columnheader">Units</span> : null}
          {columns.roles ? <span role="columnheader">Roles</span> : null}
          {columns.ageGroups ? <span role="columnheader">Age group</span> : null}
        </div>
      </div>
      <div role="rowgroup" className="col-span-full divide-y lg:grid lg:grid-cols-subgrid">
        {rows.map((row) => {
          const contact = [row.phone, row.email].filter(Boolean).join(" · ");
          return (
            <div
              role="row"
              key={row.personId}
              className={cn(
                "relative col-span-full grid gap-x-3 gap-y-1.5 px-4 py-3 transition-colors hover:bg-muted/30 lg:grid-cols-subgrid lg:items-center lg:gap-x-4",
                showSelection ? "grid-cols-[1.25rem_minmax(0,1fr)]" : "grid-cols-1",
                selected.has(row.personId) && "bg-primary/[0.05]",
              )}
            >
              {showSelection ? (
                <span role="cell" className="row-span-6 flex pt-1 max-lg:col-start-1 max-lg:row-start-1 lg:row-span-1 lg:items-center lg:pt-0">
                  <Checkbox
                    checked={selected.has(row.personId)}
                    onCheckedChange={() => onToggle(row.personId)}
                    aria-label={`Select ${row.fullName}`}
                    className="relative z-10"
                  />
                </span>
              ) : null}
              <span role="cell" className={cn("flex min-w-0 flex-col", showSelection && "max-lg:col-start-2")}>
                <Link
                  href={`/o/${orgSlug}/people/${row.personId}`}
                  className="truncate font-medium text-foreground outline-none after:absolute after:inset-0 hover:text-primary focus-visible:underline"
                >
                  {row.fullName}
                </Link>
                {contact ? <span className="truncate text-[13px] text-muted-foreground">{contact}</span> : null}
              </span>
              {columns.membership ? (
                <span role="cell" className={cn("flex flex-wrap items-center gap-2", showSelection && "max-lg:col-start-2")}>
                  {row.membership ? (
                    <>
                      <StatusBadge kind="membershipShort" status={row.membership.status} />
                      {row.membership.memberCode ? (
                        <span className="font-mono text-xs text-muted-foreground tabular-nums">{row.membership.memberCode}</span>
                      ) : null}
                    </>
                  ) : (
                    <span className="text-[13px] text-muted-foreground">Not registered</span>
                  )}
                </span>
              ) : null}
              {columns.units ? (
                <span role="cell" className={cn("min-w-0 text-[13px] text-foreground/85", showSelection && "max-lg:col-start-2")}>
                  <TruncatedList items={(row.units ?? []).map((u) => u.name)} empty="No units" label="Units" />
                </span>
              ) : null}
              {columns.roles ? (
                <span role="cell" className={cn("min-w-0 text-[13px] text-foreground/85", showSelection && "max-lg:col-start-2", (row.roles ?? []).length === 0 && "max-lg:hidden")}>
                  <TruncatedList items={(row.roles ?? []).map((r) => r.title)} empty="—" label="Roles" />
                </span>
              ) : null}
              {columns.ageGroups ? (
                <span role="cell" className={cn("text-[13px] text-muted-foreground", showSelection && "max-lg:col-start-2", !row.ageGroup && "max-lg:hidden")}>
                  <span className="lg:hidden">Age group: </span>
                  {row.ageGroup ? (row.ageGroup.subgroup ?? row.ageGroup.label) : "Not recorded"}
                </span>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TruncatedList({ items, empty, label }: { items: string[]; empty: string; label: string }) {
  if (items.length === 0) return <span className="text-muted-foreground max-lg:hidden">{empty}</span>;
  const shown = items.slice(0, 2);
  const more = items.length - shown.length;
  return (
    <span className="line-clamp-2" title={items.join(", ")}>
      <span className="text-muted-foreground lg:hidden">{label}: </span>
      {shown.join(", ")}
      {more > 0 ? <span className="text-muted-foreground"> +{more}</span> : null}
    </span>
  );
}
