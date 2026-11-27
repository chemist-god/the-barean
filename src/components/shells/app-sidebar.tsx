"use client";

import { PanelLeftCloseIcon, PanelLeftOpenIcon } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/reui/badge";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { activeItemKey, workspaceForPath } from "@/lib/nav-model";
import { cn } from "@/lib/utils";

import { BrandLogo } from "./brand-logo";
import { NAV_ICONS, WORKSPACE_ICONS } from "./nav-icons";
import type { ShellContext } from "./shell-types";
import { useOrgPath } from "./use-org-path";

/**
 * Icon rail (workspace switch) + contextual sidebar, in one collapsible
 * panel: expanded 64 + 248px, collapsed to the 64px rail, a sheet below
 * 1024px where the workspace switch stays reachable (DS-004).
 */
export function AppSidebar({ context }: { context: ShellContext }) {
  const path = useOrgPath(context.orgSlug);
  const { state, toggleSidebar, isMobile, setOpenMobile } = useSidebar();
  const currentKey = workspaceForPath(path);
  const workspace =
    context.workspaces.find((candidate) => candidate.key === currentKey) ?? context.workspaces[0];
  const active = activeItemKey(context.workspaces, path);
  const base = `/o/${context.orgSlug}`;
  const close = () => {
    if (isMobile) setOpenMobile(false);
  };

  return (
    <Sidebar collapsible="icon" className="border-r-0">
      <div className="flex h-full min-h-0">
        <nav
          aria-label="Workspaces"
          className="flex w-16 shrink-0 flex-col items-center gap-2 bg-rail py-3 text-rail-foreground [--ring:var(--rail-foreground)]"
        >
          <Link
            href={base}
            onClick={close}
            className="mb-2 flex size-10 items-center justify-center overflow-hidden rounded-lg bg-card"
          >
            <BrandLogo logo={context.brand.logo} name={context.brand.displayName} height={36} />
            <span className="sr-only">{context.brand.displayName} home</span>
          </Link>
          {context.workspaces.map((candidate) => {
            const Icon = WORKSPACE_ICONS[candidate.icon];
            const first = candidate.groups[0]?.items[0];
            const selected = candidate.key === workspace?.key;
            return (
              <Tooltip key={candidate.key}>
                <TooltipTrigger asChild>
                  <Link
                    href={`${base}${first?.path ?? ""}`}
                    onClick={close}
                    aria-current={selected ? "page" : undefined}
                    className={cn(
                      "flex size-11 items-center justify-center rounded-lg transition-colors",
                      selected
                        ? "bg-rail-active text-rail-active-foreground"
                        : "hover:bg-rail-foreground/15",
                    )}
                  >
                    <Icon className="size-5" aria-hidden />
                    <span className="sr-only">{candidate.label}</span>
                  </Link>
                </TooltipTrigger>
                <TooltipContent side="right">{candidate.label}</TooltipContent>
              </Tooltip>
            );
          })}
          <div className="mt-auto">
            {!isMobile ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={toggleSidebar}
                    className="flex size-11 items-center justify-center rounded-lg hover:bg-rail-foreground/15"
                    aria-expanded={state === "expanded"}
                  >
                    {state === "expanded" ? (
                      <PanelLeftCloseIcon className="size-5" aria-hidden />
                    ) : (
                      <PanelLeftOpenIcon className="size-5" aria-hidden />
                    )}
                    <span className="sr-only">
                      {state === "expanded" ? "Collapse sections" : "Expand sections"}
                    </span>
                  </button>
                </TooltipTrigger>
                <TooltipContent side="right">
                  {state === "expanded" ? "Collapse" : "Expand"} (Ctrl+B)
                </TooltipContent>
              </Tooltip>
            ) : null}
          </div>
        </nav>

        <div className="flex min-w-0 flex-1 flex-col group-data-[collapsible=icon]:hidden">
          <SidebarHeader className="border-b px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="size-2 shrink-0 rounded-full bg-brand-highlight" aria-hidden />
              <div className="min-w-0">
                <p className="truncate font-heading text-sm font-semibold">
                  {context.organizationName}
                </p>
                <p className="truncate text-xs text-muted-foreground">{workspace?.label}</p>
              </div>
            </div>
          </SidebarHeader>
          <SidebarContent>
            {workspace?.groups.map((group) => (
              <SidebarGroup key={group.label}>
                <SidebarGroupLabel className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  {group.label}
                </SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {group.items.map((item) => {
                      const Icon = NAV_ICONS[item.icon];
                      const isActive = item.key === active;
                      return (
                        <SidebarMenuItem key={item.key}>
                          <SidebarMenuButton
                            asChild
                            isActive={isActive}
                            className="h-10 data-[active=true]:bg-sidebar-accent data-[active=true]:font-semibold"
                          >
                            <Link
                              href={`${base}${item.path}`}
                              onClick={close}
                              aria-current={isActive ? "page" : undefined}
                            >
                              <Icon aria-hidden />
                              <span>{item.label}</span>
                              {item.pending ? (
                                <Badge variant="outline" size="sm" className="ml-auto">
                                  Soon
                                </Badge>
                              ) : null}
                            </Link>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      );
                    })}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            ))}
          </SidebarContent>
        </div>
      </div>
    </Sidebar>
  );
}
