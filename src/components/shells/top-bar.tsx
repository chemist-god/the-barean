"use client";

import { MenuIcon } from "lucide-react";
import Link from "next/link";
import { Fragment } from "react";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { useSidebar } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import { flatItems, activeItemKey, workspaceForPath } from "@/lib/nav-model";

import { AccountMenu } from "./account-menu";
import { CommandSearch } from "./command-search";
import type { ShellContext } from "./shell-types";
import { ThemeToggle } from "./theme-toggle";
import { useOrgPath } from "./use-org-path";

const DETAIL_LABELS: Record<string, string> = {
  people: "Person",
  units: "Unit",
  access: "Account",
};

/** Breadcrumb reflects the real context, not route-group names (DS-004). */
function useCrumbs(context: ShellContext) {
  const path = useOrgPath(context.orgSlug);
  const base = `/o/${context.orgSlug}`;
  const items = flatItems(context.workspaces);
  const activeKey = activeItemKey(context.workspaces, path);
  const section = items.find((item) => item.key === activeKey) ?? null;
  const workspace = context.workspaces.find((w) => w.key === workspaceForPath(path));
  const crumbs: { label: string; href: string | null }[] = [];
  if (workspace && workspace.key === "administration") {
    crumbs.push({ label: "Administration", href: `${base}/admin` });
  }
  if (section && section.path !== "" && !(workspace?.key === "administration" && section.path === "/admin")) {
    crumbs.push({ label: section.label, href: `${base}${section.path}` });
  }
  if (section && path.length > section.path.length + 1) {
    const rest = path.slice(section.path.length + 1).split("/");
    const parent = section.path.split("/").pop() ?? "";
    if (rest[0] === "new" || (parent === "admin" && rest[0] === "invitations")) {
      crumbs.push({ label: rest[0] === "new" ? "New" : "New invitation", href: null });
    } else {
      crumbs.push({ label: DETAIL_LABELS[parent] ?? "Details", href: null });
    }
  }
  const title = crumbs.at(-1)?.label ?? section?.label ?? "Home";
  return { crumbs, title, base };
}

export function TopBar({ context }: { context: ShellContext }) {
  const { toggleSidebar } = useSidebar();
  const { crumbs, base } = useCrumbs(context);

  return (
    <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b bg-background/95 px-3 backdrop-blur supports-[backdrop-filter]:bg-background/85 sm:px-4 lg:h-16 lg:px-6">
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        onClick={toggleSidebar}
        aria-label="Open navigation"
      >
        <MenuIcon aria-hidden />
      </Button>
      <Breadcrumb className="hidden min-w-0 flex-1 md:block">
        <BreadcrumbList className="flex-nowrap">
          {/* Below 1280px only the last two levels show, so the bar never wraps. */}
          <BreadcrumbItem className={cn(crumbs.length > 1 && "hidden xl:inline-flex")}>
            {crumbs.length === 0 ? (
              <BreadcrumbPage>Home</BreadcrumbPage>
            ) : (
              <BreadcrumbLink asChild>
                <Link href={base}>Home</Link>
              </BreadcrumbLink>
            )}
          </BreadcrumbItem>
          {crumbs.map((crumb, index) => {
            const last = index === crumbs.length - 1;
            const collapsible = index < crumbs.length - 2;
            return (
              <Fragment key={`${crumb.label}-${index}`}>
                <BreadcrumbSeparator className={cn(!last && "hidden xl:inline-flex")} />
                <BreadcrumbItem className={cn("min-w-0", collapsible && "hidden xl:inline-flex")}>
                  {crumb.href && !last ? (
                    <BreadcrumbLink asChild>
                      <Link href={crumb.href} className="truncate">
                        {crumb.label}
                      </Link>
                    </BreadcrumbLink>
                  ) : (
                    <BreadcrumbPage className="truncate">{crumb.label}</BreadcrumbPage>
                  )}
                </BreadcrumbItem>
              </Fragment>
            );
          })}
        </BreadcrumbList>
      </Breadcrumb>
      <div className="flex min-w-0 flex-1 justify-center md:flex-[2]">
        <CommandSearch context={context} />
      </div>
      <div className="flex flex-1 items-center justify-end gap-1">
        <ThemeToggle />
        <AccountMenu context={context} />
      </div>
    </header>
  );
}
