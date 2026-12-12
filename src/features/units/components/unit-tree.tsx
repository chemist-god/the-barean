"use client";

import {
  ChevronRightIcon,
  FolderIcon,
  MoreHorizontalIcon,
  PlusIcon,
  SearchIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { StatusBadge } from "@/components/patterns/status-badge";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import type { UnitNode } from "../schemas";
import {
  branchIds,
  childrenSummary,
  countUnits,
  displayClassification,
  flattenVisible,
  visibleTree,
  type VisibleUnit,
} from "../view-models";
import { UnitFormDialog } from "./unit-form-dialog";

/**
 * Organizational tree. One tab stop, arrow keys move, Enter opens the unit.
 * Secondary actions stay quiet on desktop until hover or focus, and stay
 * reachable from the row menu on a narrow screen.
 */
export function UnitTree({
  orgSlug,
  nodes,
  canCreate,
  showArchived = false,
}: {
  orgSlug: string;
  nodes: UnitNode[];
  canCreate: boolean;
  showArchived?: boolean;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [collapsed, setCollapsed] = useState(() => new Set(branchIds(nodes)));
  const [activeId, setActiveId] = useState<string | null>(null);
  const [adding, setAdding] = useState<{ id: string; name: string } | null>(null);

  const drawn = useMemo(() => visibleTree(nodes, collapsed, query), [nodes, collapsed, query]);
  const rows = useMemo(() => flattenVisible(drawn), [drawn]);
  const total = countUnits(nodes);
  const branches = useMemo(() => branchIds(nodes), [nodes]);
  const active = rows.some((row) => row.node.id === activeId) ? activeId : null;
  const needle = query.trim();
  const allOpen = branches.length > 0 && branches.every((id) => !collapsed.has(id));
  const allClosed = branches.length === 0 || branches.every((id) => collapsed.has(id));

  const setBranch = (id: string, open: boolean) =>
    setCollapsed((current) => {
      const next = new Set(current);
      if (open) next.delete(id);
      else next.add(id);
      return next;
    });

  const focusRow = (id: string) => {
    setActiveId(id);
    document.getElementById(`unit-row-${id}`)?.focus();
  };

  const onTreeKeyDown = (event: React.KeyboardEvent<HTMLUListElement>) => {
    const target = event.target as HTMLElement;
    if (target.closest("[data-row-action]")) return;
    if (rows.length === 0) return;
    const index = Math.max(0, rows.findIndex((row) => row.node.id === (active ?? rows[0]?.node.id)));
    const current = rows[index];
    if (!current) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      const next = rows[Math.min(rows.length - 1, index + 1)];
      if (next) focusRow(next.node.id);
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      const next = rows[Math.max(0, index - 1)];
      if (next) focusRow(next.node.id);
      return;
    }
    if (event.key === "Home") {
      event.preventDefault();
      const first = rows[0];
      if (first) focusRow(first.node.id);
      return;
    }
    if (event.key === "End") {
      event.preventDefault();
      const last = rows[rows.length - 1];
      if (last) focusRow(last.node.id);
      return;
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      const child = rows[index + 1];
      if (child?.parentId === current.node.id) focusRow(child.node.id);
      else if (current.node.children.length > 0) setBranch(current.node.id, true);
      return;
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      const child = rows[index + 1];
      const forcedOpen = needle !== "" && current.node.children.some((item) => descendantMatches(item, needle));
      if (child?.parentId === current.node.id && !forcedOpen) setBranch(current.node.id, false);
      else if (current.parentId) focusRow(current.parentId);
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      router.push(`/o/${orgSlug}/units/${current.node.id}`);
      return;
    }
    if (event.key === " ") {
      event.preventDefault();
      if (current.node.children.length > 0) setBranch(current.node.id, !current.open);
      else router.push(`/o/${orgSlug}/units/${current.node.id}`);
    }
  };

  const countLabel = needle
    ? `${rows.length} of ${total}`
    : `${total} ${total === 1 ? "unit" : "units"}`;

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <label className="relative min-w-0 sm:w-64">
          <span className="sr-only">Find a unit</span>
          <SearchIcon
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            name="unit-filter"
            autoComplete="off"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Find a unit…"
            className="h-8 pl-8"
          />
        </label>
        <div className="flex w-full items-center gap-1 sm:w-auto">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 px-2"
            disabled={allOpen}
            onClick={() => setCollapsed(new Set())}
          >
            Expand all
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 px-2"
            disabled={allClosed}
            onClick={() => setCollapsed(new Set(branches))}
          >
            Collapse all
          </Button>
          <p className="ml-auto px-1 text-xs text-muted-foreground tabular-nums sm:ml-1" aria-live="polite">
            {countLabel}
            {showArchived ? <span className="sr-only">, including archived</span> : null}
          </p>
        </div>
      </div>

      <div className="min-w-0 rounded-xl border bg-card p-1">
        {rows.length === 0 ? (
          <div role="status" className="flex flex-col items-center gap-2 px-3 py-8 text-center">
            <p className="text-sm text-pretty text-muted-foreground">No units match “{needle}”.</p>
            <Button type="button" variant="ghost" size="sm" className="h-8" onClick={() => setQuery("")}>
              Clear search
            </Button>
          </div>
        ) : (
          <ul role="tree" aria-label="Units" className="flex flex-col" onKeyDown={onTreeKeyDown}>
            {drawn.map((item) => (
              <UnitBranch
                key={item.node.id}
                item={item}
                orgSlug={orgSlug}
                canCreate={canCreate}
                activeId={active}
                firstId={rows[0]?.node.id ?? null}
                onActive={setActiveId}
                onToggle={(id, open) => setBranch(id, open)}
                onAdd={setAdding}
              />
            ))}
          </ul>
        )}
      </div>

      {adding ? (
        <UnitFormDialog
          key={adding.id}
          orgSlug={orgSlug}
          open
          onOpenChange={(next) => {
            if (!next) setAdding(null);
          }}
          mode={{ kind: "create", parent: adding }}
        />
      ) : null}
    </div>
  );
}

function descendantMatches(node: UnitNode, needle: string): boolean {
  const haystack = `${node.name} ${displayClassification(node.classification)}`.toLowerCase();
  return haystack.includes(needle.toLowerCase()) || node.children.some((child) => descendantMatches(child, needle));
}

function UnitBranch({
  item,
  orgSlug,
  canCreate,
  activeId,
  firstId,
  onActive,
  onToggle,
  onAdd,
}: {
  item: VisibleUnit;
  orgSlug: string;
  canCreate: boolean;
  activeId: string | null;
  firstId: string | null;
  onActive: (id: string) => void;
  onToggle: (id: string, open: boolean) => void;
  onAdd: (parent: { id: string; name: string }) => void;
}) {
  const { node, level, open, isLast, children } = item;
  const hasChildren = node.children.length > 0;
  const archived = node.status === "ARCHIVED";
  const summary = childrenSummary(node.children);
  const classification = displayClassification(node.classification);
  const selected = activeId === node.id;
  const tabbable = selected || (activeId === null && node.id === firstId);
  const href = `/o/${orgSlug}/units/${node.id}`;
  const canAdd = canCreate && !archived;

  return (
    <li className="relative">
      {level > 1 && isLast ? (
        <span aria-hidden className="pointer-events-none absolute top-4.5 right-auto bottom-0 left-0 w-px bg-card" />
      ) : null}
      {level > 1 ? (
        <span aria-hidden className="pointer-events-none absolute top-4.5 left-0 h-px w-4 bg-border" />
      ) : null}
      <div
        id={`unit-row-${node.id}`}
        role="treeitem"
        aria-level={level}
        aria-expanded={hasChildren ? open : undefined}
        aria-selected={selected}
        aria-label={[node.name, classification, summary, archived ? "Archived" : null].filter(Boolean).join(", ")}
        tabIndex={tabbable ? 0 : -1}
        onFocus={() => onActive(node.id)}
        className={cn(
          "group relative flex min-h-9 items-center gap-1 rounded-md pr-1 hover:bg-accent/60",
          level > 1 && "ml-4",
        )}
      >
        {hasChildren ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="size-8 shrink-0"
            tabIndex={-1}
            aria-label={`${open ? "Collapse" : "Expand"} ${node.name}`}
            onClick={() => onToggle(node.id, !open)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") event.stopPropagation();
            }}
          >
            <ChevronRightIcon
              className={cn(
                "size-4 transition-transform duration-150 ease-out motion-reduce:transition-none",
                open && "rotate-90",
              )}
              aria-hidden
            />
          </Button>
        ) : (
          <span className="size-8 shrink-0" aria-hidden />
        )}
        <span className="hidden size-4 shrink-0 items-center justify-center sm:flex" aria-hidden>
          {hasChildren ? (
            <FolderIcon className={cn("size-3.5", level === 1 ? "text-primary" : "text-muted-foreground")} />
          ) : (
            <span className="size-1.5 rounded-full bg-muted-foreground/70" />
          )}
        </span>
        <Link tabIndex={-1} href={href} className="flex min-w-0 flex-1 items-center gap-2 py-1">
          <span
            title={node.name}
            className={cn(
              "min-w-0 flex-1 truncate text-sm",
              level === 1 ? "font-medium" : "font-normal",
              archived && "text-muted-foreground",
            )}
          >
            {node.name}
          </span>
          <Badge
            variant="outline"
            size="sm"
            className="hidden max-w-28 shrink truncate font-normal text-muted-foreground sm:inline-flex sm:group-hover:invisible sm:group-focus-within:invisible"
          >
            {classification}
          </Badge>
          {summary ? (
            <span className="shrink-0 text-xs text-muted-foreground tabular-nums sm:group-hover:invisible sm:group-focus-within:invisible">
              {summary}
            </span>
          ) : null}
          {archived ? <StatusBadge kind="unit" status="ARCHIVED" /> : null}
        </Link>
        <div
          data-row-action
          className={cn(
            "flex shrink-0 items-center",
            "sm:pointer-events-none sm:absolute sm:top-1/2 sm:right-1 sm:-translate-y-1/2 sm:opacity-0",
            "sm:group-hover:pointer-events-auto sm:group-hover:opacity-100",
            "sm:group-focus-within:pointer-events-auto sm:group-focus-within:opacity-100",
          )}
        >
          {canAdd ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="hidden h-7 px-2 text-xs sm:inline-flex"
              tabIndex={tabbable ? 0 : -1}
              aria-label={`Add a sub-unit inside ${node.name}`}
              onClick={() => onAdd({ id: node.id, name: node.name })}
            >
              <PlusIcon aria-hidden />
              Sub-unit
            </Button>
          ) : null}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="size-8"
                tabIndex={tabbable ? 0 : -1}
                aria-label={`Actions for ${node.name}`}
              >
                <MoreHorizontalIcon aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-40">
              <DropdownMenuItem asChild className="min-h-9">
                <Link href={href}>Open</Link>
              </DropdownMenuItem>
              {canAdd ? (
                <DropdownMenuItem className="min-h-9" onSelect={() => onAdd({ id: node.id, name: node.name })}>
                  Add sub-unit
                </DropdownMenuItem>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      {open && children.length > 0 ? (
        <ul
          role="group"
          className="relative ml-4.5 before:pointer-events-none before:absolute before:-top-4.5 before:bottom-0 before:left-0 before:w-px before:bg-border before:content-[''] motion-safe:animate-in motion-safe:fade-in-0 motion-safe:[animation-duration:150ms]"
        >
          {children.map((child) => (
            <UnitBranch
              key={child.node.id}
              item={child}
              orgSlug={orgSlug}
              canCreate={canCreate}
              activeId={activeId}
              firstId={firstId}
              onActive={onActive}
              onToggle={onToggle}
              onAdd={onAdd}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
}
