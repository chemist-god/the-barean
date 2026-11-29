"use client";

import { TenantQueryProvider } from "@/components/providers/query-provider";
import { cn } from "@/lib/utils";

import { FloatingChrome } from "./floating-chrome";
import type { ShellContext } from "./shell-types";
import { useOrgPath } from "./use-org-path";

/**
 * Organization shell. Home is full-bleed under the floating chrome.
 * Every other screen keeps the canvas clear of the rail and the section capsule.
 */
export function TenantShell({
  context,
  children,
}: {
  context: ShellContext;
  children: React.ReactNode;
}) {
  const path = useOrgPath(context.orgSlug);
  const home = path === "" || path === "/";

  return (
    <TenantQueryProvider organizationId={context.organizationId} sessionId={context.sessionId}>
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-primary px-3 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <div className="relative min-h-dvh bg-background">
        <FloatingChrome context={context} />
        <main
          id="main"
          tabIndex={-1}
          className={cn(
            "min-w-0 outline-none",
            home
              ? ""
              : "px-4 pt-[calc(4.75rem+env(safe-area-inset-top,0px))] pb-8 lg:px-0 lg:pt-[4.5rem] lg:pr-6 lg:pb-10 lg:pl-[84px]",
          )}
        >
          {children}
        </main>
      </div>
    </TenantQueryProvider>
  );
}
