"use client";

import { ChevronDownIcon, HomeIcon } from "lucide-react";
import Link from "next/link";
import { useState, type ReactElement } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { activeItemKey, workspaceForPath, type NavItem, type Workspace } from "@/lib/nav-model";
import { cn } from "@/lib/utils";

import { AccountMenu } from "./account-menu";
import { BrandLogo } from "./brand-logo";
import { CommandSearch } from "./command-search";
import { NAV_ICONS, WORKSPACE_ICONS } from "./nav-icons";
import type { ShellContext } from "./shell-types";
import { ThemeToggle } from "./theme-toggle";
import { useOrgPath } from "./use-org-path";

const railButton =
  "size-8 rounded-full text-[var(--glass-foreground)] hover:bg-[var(--glass-hover)] hover:text-[var(--glass-foreground)] data-[state=open]:bg-[var(--glass-selected)]";
const railSelected = "bg-[var(--glass-selected)] shadow-[inset_0_0_0_1px_var(--glass-selected-border)]";

function sectionLabel(item: NavItem): string {
  return item.key === "home" ? "Overview" : item.label;
}

function workspaceItems(workspace: Workspace): NavItem[] {
  return workspace.groups.flatMap((group) => group.items);
}

function RailTip({ label, children }: { label: string; children: ReactElement }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  );
}

function WorkspaceFlyout({
  workspace,
  base,
  activeKey,
  selected,
}: {
  workspace: Workspace;
  base: string;
  activeKey: string | null;
  selected: boolean;
}) {
  const Icon = WORKSPACE_ICONS[workspace.icon];
  const items = workspaceItems(workspace);
  return (
    <Popover>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              aria-label={workspace.label}
              aria-pressed={selected}
              className={cn(railButton, selected && railSelected)}
            >
              <Icon className="size-4" aria-hidden />
            </Button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent side="right">{workspace.label}</TooltipContent>
      </Tooltip>
      <PopoverContent side="right" align="start" className="w-56 gap-0.5 p-1.5">
        <p className="px-2 pt-1 pb-1.5 text-xs font-medium text-muted-foreground">{workspace.label}</p>
        <ul>
          {items.map((item) => {
            const ItemIcon = NAV_ICONS[item.icon];
            const current = item.key === activeKey;
            return (
              <li key={item.key}>
                <Link
                  href={`${base}${item.path}`}
                  aria-current={current ? "page" : undefined}
                  className={cn(
                    "flex h-9 items-center gap-2 rounded-md px-2 text-sm font-medium text-popover-foreground hover:bg-accent",
                    current && "bg-accent",
                  )}
                >
                  <ItemIcon className="size-4 text-muted-foreground" aria-hidden />
                  {sectionLabel(item)}
                </Link>
              </li>
            );
          })}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

function SectionLinks({
  items,
  base,
  activeKey,
  onNavigate,
  className,
}: {
  items: readonly NavItem[];
  base: string;
  activeKey: string | null;
  onNavigate?: () => void;
  className?: string;
}) {
  return (
    <ul data-sidebar="menu" className={className}>
      {items.map((item) => {
        const current = item.key === activeKey;
        return (
          <li key={item.key}>
            <Link
              href={`${base}${item.path}`}
              aria-current={current ? "page" : undefined}
              onClick={onNavigate}
              className={cn(
                "flex h-8 items-center rounded-full px-3 text-xs font-medium whitespace-nowrap text-[var(--glass-foreground)] transition-colors duration-150 hover:bg-[var(--glass-hover)]",
                current && railSelected,
              )}
            >
              {sectionLabel(item)}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function WorkspaceMenuButton({
  workspace,
  open,
  onOpen,
}: {
  workspace: Workspace | null;
  open: boolean;
  onOpen: () => void;
}) {
  const Icon = workspace ? WORKSPACE_ICONS[workspace.icon] : HomeIcon;
  return (
    <Button
      variant="ghost"
      aria-label="Workspaces"
      aria-expanded={open}
      onClick={onOpen}
      className="size-11 rounded-full text-[var(--glass-foreground)] hover:bg-[var(--glass-hover)] hover:text-[var(--glass-foreground)]"
    >
      <Icon className="size-[18px]" aria-hidden />
    </Button>
  );
}

/**
 * Floating glass rail, section capsule, and mobile navigation.
 * Photographic treatment stays on Home; this chrome is shared.
 */
export function FloatingChrome({ context }: { context: ShellContext }) {
  const path = useOrgPath(context.orgSlug);
  const base = `/o/${context.orgSlug}`;
  const activeKey = activeItemKey(context.workspaces, path);
  const workspaceKey = workspaceForPath(path);
  const workspace =
    context.workspaces.find((item) => item.key === workspaceKey) ?? context.workspaces[0] ?? null;
  const home = path === "" || path === "/";
  // The dialog stays open only for the path it was opened on, so navigation closes it.
  const [openPath, setOpenPath] = useState<string | null>(null);
  const [panelKey, setPanelKey] = useState<Workspace["key"] | null>(null);
  const open = openPath === path;
  const setOpen = (next: boolean) => {
    setOpenPath(next ? path : null);
    if (next) setPanelKey(null);
  };

  const panel =
    context.workspaces.find((item) => item.key === (panelKey ?? workspace?.key)) ?? workspace;
  const sectionItems = workspace ? workspaceItems(workspace) : [];
  const currentLabel = sectionItems.find((item) => item.key === activeKey);
  const sectionTitle = currentLabel ? sectionLabel(currentLabel) : (workspace?.label ?? "Home");

  return (
    <>
      <nav
        aria-label="Workspaces"
        className="glass-nav fixed top-3 bottom-3 left-3 z-40 hidden w-12 flex-col items-center overflow-y-auto rounded-full px-1 py-2 lg:flex"
      >
        <RailTip label={context.brand.displayName}>
          <Link
            href={base}
            aria-label={`${context.brand.displayName} home`}
            className="flex size-8 items-center justify-center overflow-hidden rounded-full"
          >
            <BrandLogo logo={context.brand.logo} name={context.brand.displayName} height={28} priority decorative />
          </Link>
        </RailTip>
        <div className="mt-2 flex flex-col items-center gap-1.5">
          <RailTip label="Home">
            <Button variant="ghost" asChild className={cn(railButton, home && railSelected)}>
              <Link href={base} aria-label="Home" aria-current={home ? "page" : undefined}>
                <HomeIcon className="size-4" aria-hidden />
              </Link>
            </Button>
          </RailTip>
          {context.workspaces.map((item) => (
            <WorkspaceFlyout
              key={item.key}
              workspace={item}
              base={base}
              activeKey={activeKey}
              selected={item.key === workspaceKey && !home}
            />
          ))}
        </div>
        <div className="mt-auto flex flex-col items-center gap-1.5 pt-3">
          <CommandSearch context={context} />
          <ThemeToggle className="size-8 rounded-full text-[var(--glass-foreground)] hover:bg-[var(--glass-hover)] hover:text-[var(--glass-foreground)]" />
          <AccountMenu context={context} />
        </div>
      </nav>

      {sectionItems.length > 0 ? (
        <div className="pointer-events-none fixed top-3 right-6 left-[84px] z-40 hidden justify-center lg:flex">
          <nav
            aria-label="Sections"
            data-slot="sidebar"
            className="glass-nav pointer-events-auto flex h-10 max-w-full items-center rounded-full p-1"
          >
            <SectionLinks items={sectionItems} base={base} activeKey={activeKey} className="flex items-center" />
          </nav>
        </div>
      ) : null}

      <header className="glass-nav fixed inset-x-3 top-[max(0.75rem,env(safe-area-inset-top))] z-40 flex h-[52px] items-center gap-0.5 rounded-full px-1.5 lg:hidden">
        <Link
          href={base}
          aria-label={`${context.brand.displayName} home`}
          className="flex size-11 shrink-0 items-center justify-center"
        >
          <BrandLogo logo={context.brand.logo} name={context.brand.displayName} height={28} priority decorative />
        </Link>
        <p className="min-w-0 flex-1 truncate px-1 text-xs font-medium text-[var(--glass-foreground)] min-[400px]:text-[13px]">
          {sectionTitle}
        </p>
        <CommandSearch context={context} />
        <WorkspaceMenuButton workspace={workspace} open={open} onOpen={() => setOpen(true)} />
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button
              variant="ghost"
              aria-label="Open navigation"
              className="size-11 rounded-full text-[var(--glass-foreground)] hover:bg-[var(--glass-hover)] hover:text-[var(--glass-foreground)]"
            >
              <ChevronDownIcon className="size-[18px]" aria-hidden />
            </Button>
          </DialogTrigger>
          <DialogContent
            className="mobile-nav-panel !top-[calc(max(0.75rem,env(safe-area-inset-top))+4.25rem)] !left-3 !flex max-h-[min(28rem,calc(100dvh-6rem-env(safe-area-inset-bottom)))] w-[min(88vw,22rem)] !max-w-none !translate-x-0 !translate-y-0 flex-col gap-3 overflow-y-auto rounded-[24px] p-3 text-[var(--glass-foreground)] shadow-overlay sm:!max-w-none"
            style={{ backgroundColor: "var(--glass-fallback)" }}
          >
            <DialogHeader className="pr-8">
              <DialogTitle className="text-sm text-[var(--glass-foreground)]">Navigation</DialogTitle>
              <DialogDescription className="text-[13px] text-[var(--glass-muted)]">
                {context.organizationName}
              </DialogDescription>
            </DialogHeader>
            <div className="flex min-h-0 gap-2">
              <div className="flex w-11 shrink-0 flex-col items-center gap-1" aria-label="Workspaces">
                {context.workspaces.map((item) => {
                  const Icon = WORKSPACE_ICONS[item.icon];
                  const selected = item.key === panel?.key;
                  return (
                    <Button
                      key={item.key}
                      variant="ghost"
                      aria-label={item.label}
                      aria-pressed={selected}
                      onClick={() => setPanelKey(item.key)}
                      className={cn(
                        "size-11 rounded-full text-[var(--glass-foreground)] hover:bg-[var(--glass-hover)] hover:text-[var(--glass-foreground)]",
                        selected && railSelected,
                      )}
                    >
                      <Icon className="size-4" aria-hidden />
                    </Button>
                  );
                })}
              </div>
              <div className="min-w-0 flex-1">
                <p className="px-2 pb-1 text-xs font-medium text-[var(--glass-muted)]">{panel?.label}</p>
                <ul className="flex flex-col">
                  {(panel ? workspaceItems(panel) : []).map((item) => {
                    const Icon = NAV_ICONS[item.icon];
                    const current = item.key === activeKey;
                    return (
                      <li key={item.key}>
                        <Link
                          href={`${base}${item.path}`}
                          aria-current={current ? "page" : undefined}
                          onClick={() => setOpen(false)}
                          className={cn(
                            "flex h-11 items-center gap-2 rounded-lg px-2 text-sm font-medium text-[var(--glass-foreground)] hover:bg-[var(--glass-hover)]",
                            current && railSelected,
                          )}
                        >
                          <Icon className="size-4" aria-hidden />
                          {sectionLabel(item)}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
            <div className="border-t border-[var(--glass-border)] pt-2">
              <ThemeToggle
                labelled
                className="text-[var(--glass-foreground)] hover:bg-[var(--glass-hover)] hover:text-[var(--glass-foreground)]"
              />
            </div>
          </DialogContent>
        </Dialog>
      </header>
    </>
  );
}
