import { Suspense } from "react";
import { redirect } from "next/navigation";

import { QueryProvider } from "@/components/providers/query-provider";
import { RefreshSession } from "@/components/session/refresh-session";
import { AppFrame } from "@/components/shell/chrome";
import {
  SessionMismatch,
  SessionUnavailable,
  UnknownAddress,
  Unconfigured,
} from "@/components/shell/status";
import { Skeleton } from "@/components/ui/skeleton";
import { resolveTenant } from "@/server/caller";

export const instant = false;

export default function TenantLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ orgSlug: string }>;
}) {
  return (
    <Suspense fallback={<TenantFallback />}>
      <TenantShell params={params}>{children}</TenantShell>
    </Suspense>
  );
}

async function TenantShell({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  const view = await resolveTenant(orgSlug);
  switch (view.kind) {
    case "unconfigured":
      return <Unconfigured />;
    case "unknown-slug":
      return <UnknownAddress />;
    case "anonymous":
      redirect(`/o/${orgSlug}/login`);
    case "mismatch":
      return <SessionMismatch continueSlug={view.continueSlug} />;
    case "refresh":
      return (
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
          <RefreshSession returnTo={view.returnTo} />
        </main>
      );
    case "unavailable":
      return <SessionUnavailable />;
    case "ready":
      return (
        <QueryProvider>
          <AppFrame orgSlug={orgSlug} caller={view.caller}>
            {children}
          </AppFrame>
        </QueryProvider>
      );
  }
}

function TenantFallback() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-3 px-4 py-6">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-24 w-full" />
    </div>
  );
}
