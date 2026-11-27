import { cookies } from "next/headers";

import { pageTenant } from "@/components/shells/tenant-gate";
import { TenantShell } from "@/components/shells/tenant-shell";
import { shellContext } from "@/server/shell-context";

/**
 * Workspace layout: tenant guard, then the shell. Route groups are not a
 * security boundary; the guard here and in every page, the Server Actions
 * and the API are.
 */
export default async function WorkspaceLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ orgSlug: string }>;
}) {
  const result = await pageTenant(params);
  if (!result.ok) {
    return <div className="flex min-h-dvh flex-col bg-background">{result.gate}</div>;
  }
  const { caller, orgSlug } = result.tenant;
  const sidebarState = (await cookies()).get("sidebar_state")?.value;
  return (
    <TenantShell context={shellContext(caller, orgSlug)} defaultOpen={sidebarState !== "false"}>
      {children}
    </TenantShell>
  );
}
