"use client";

import { ChevronRightIcon, FolderTreeIcon, PlusIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { StatusBadge } from "@/components/patterns/status-badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import type { UnitNode } from "../schemas";
import { UnitFormDialog } from "./unit-form-dialog";

/**
 * Accessible tree (role=tree, aria-expanded, aria-level). Each row links to
 * the unit workspace; expand/collapse is a separate button.
 */
export function UnitTree({
  orgSlug,
  nodes,
  canCreate,
}: {
  orgSlug: string;
  nodes: UnitNode[];
  canCreate: boolean;
}) {
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const toggle = (id: string) =>
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const render = (items: UnitNode[], level: number): React.ReactNode =>
    items.map((node) => {
      const hasChildren = node.children.length > 0;
      const open = !collapsed.has(node.id);
      return (
        <li
          key={node.id}
          role="treeitem"
          aria-level={level}
          aria-expanded={hasChildren ? open : undefined}
          aria-selected={false}
          className="flex flex-col"
        >
          <div
            className="group flex min-h-12 items-center gap-1 border-b pr-2 hover:bg-accent/60"
            style={{ paddingLeft: `${(level - 1) * 1.25 + 0.5}rem` }}
          >
            {hasChildren ? (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => toggle(node.id)}
                aria-label={`${open ? "Collapse" : "Expand"} ${node.name}`}
              >
                <ChevronRightIcon className={cn("transition-transform", open && "rotate-90")} aria-hidden />
              </Button>
            ) : (
              <span className="size-9 shrink-0" aria-hidden />
            )}
            <Link
              href={`/o/${orgSlug}/units/${node.id}`}
              className="flex min-w-0 flex-1 flex-col py-2 sm:flex-row sm:items-center sm:gap-3"
            >
              <span className={cn("truncate font-medium", node.status === "ARCHIVED" && "text-muted-foreground")}>
                {node.name}
              </span>
              <span className="truncate text-xs text-muted-foreground">{node.classification}</span>
            </Link>
            {node.status === "ARCHIVED" ? <StatusBadge kind="unit" status="ARCHIVED" /> : null}
            {canCreate && node.status === "ACTIVE" ? (
              <UnitFormDialog
                orgSlug={orgSlug}
                mode={{ kind: "create", parent: { id: node.id, name: node.name } }}
                trigger={
                  <Button variant="ghost" size="icon-sm" aria-label={`Add a sub-unit to ${node.name}`}>
                    <PlusIcon aria-hidden />
                  </Button>
                }
              />
            ) : null}
          </div>
          {hasChildren && open ? (
            <ul role="group" className="flex flex-col">
              {render(node.children, level + 1)}
            </ul>
          ) : null}
        </li>
      );
    });

  if (nodes.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-10 text-center text-sm text-muted-foreground">
        <FolderTreeIcon className="size-6" aria-hidden />
        No units yet.
      </div>
    );
  }

  return (
    <ul role="tree" aria-label="Units" className="flex flex-col overflow-hidden rounded-xl border bg-card [&>li:last-child>div]:border-b-0">
      {render(nodes, 1)}
    </ul>
  );
}
