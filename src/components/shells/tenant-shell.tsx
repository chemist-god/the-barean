"use client";

import { TenantQueryProvider } from "@/components/providers/query-provider";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

import { AppSidebar } from "./app-sidebar";
import type { ShellContext } from "./shell-types";
import { TopBar } from "./top-bar";

/**
 * Organization shell: icon rail + contextual sidebar + top bar. The query
 * client is scoped to this organization and session.
 */
export function TenantShell({
  context,
  defaultOpen,
  children,
}: {
  context: ShellContext;
  defaultOpen: boolean;
  children: React.ReactNode;
}) {
  return (
    <TenantQueryProvider organizationId={context.organizationId} sessionId={context.sessionId}>
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-primary px-3 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <SidebarProvider
        defaultOpen={defaultOpen}
        style={
          {
            "--sidebar-width": "19.5rem",
            "--sidebar-width-icon": "4rem",
          } as React.CSSProperties
        }
      >
        <AppSidebar context={context} />
        <SidebarInset className="min-w-0">
          <TopBar context={context} />
          <main id="main" tabIndex={-1} className="flex min-w-0 flex-1 flex-col outline-none">
            {children}
          </main>
        </SidebarInset>
      </SidebarProvider>
    </TenantQueryProvider>
  );
}
