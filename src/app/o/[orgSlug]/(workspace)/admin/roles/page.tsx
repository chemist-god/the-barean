import { ShieldCheckIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ApiFailureState } from "@/components/patterns/api-failure";
import { Notice } from "@/components/patterns/form-error";
import { PageBody } from "@/components/patterns/page-body";
import { PageHeader } from "@/components/patterns/page-header";
import { pageTenant } from "@/components/shells/tenant-gate";
import { Badge } from "@/components/reui/badge";
import { listAccess, listPresets } from "@/features/access/api";
import { holdersOfPreset } from "@/features/access/schemas";
import { actionLabel } from "@/lib/format";
import { can } from "@/server/shell-context";

export const metadata: Metadata = { title: "Roles" };

/**
 * Role presets from GET /access/presets. "Holds all actions" is computed here
 * from GET /access grants; it is not a stored role and authorizes nothing.
 */
export default async function RolesPage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  const { caller, orgSlug } = result.tenant;
  const [presets, access] = await Promise.all([listPresets(), listAccess()]);

  return (
    <PageBody>
      <PageHeader
        title="Roles"
        description="Role presets are named bundles of actions. Applying one creates ordinary grants; no role is stored, and a role name never authorizes anything."
      />
      <Notice tone="neutral">
        To apply a preset, open an account in{" "}
        <Link href={`/o/${orgSlug}/admin/access`} className="font-medium underline underline-offset-4">
          Access &amp; invitations
        </Link>
        . Grants are then revoked one by one, as usual.
      </Notice>
      {!presets.ok ? (
        <ApiFailureState failure={presets} />
      ) : (
        <ul className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {presets.data.items.map((preset) => {
            const holders = access.ok ? holdersOfPreset(preset, access.data.items) : null;
            return (
              <li key={preset.key} className="flex flex-col gap-4 rounded-xl border bg-card p-5">
                <div className="flex gap-3">
                  <ShieldCheckIcon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                  <div>
                    <h2 className="font-heading font-semibold">{preset.label}</h2>
                    <p className="text-sm text-muted-foreground">{preset.description}</p>
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <p className="text-xs font-medium text-muted-foreground">
                    {preset.actions.length} organization-wide actions
                  </p>
                  <ul className="flex flex-wrap gap-1.5">
                    {preset.actions.map((action) => (
                      <li key={action}>
                        <Badge variant="outline" size="sm">
                          {actionLabel(action)}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="border-t pt-3">
                  <p className="text-xs font-medium text-muted-foreground">Accounts that hold all these actions</p>
                  {holders === null ? (
                    <p className="text-sm text-muted-foreground">Not available with your access.</p>
                  ) : holders.length === 0 ? (
                    <p className="text-sm text-muted-foreground">None.</p>
                  ) : (
                    <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm">
                      {holders.map((holder) => (
                        <li key={holder.id}>
                          {can(caller, "access.read") ? (
                            <Link href={`/o/${orgSlug}/admin/access/${holder.id}`} className="text-primary hover:underline">
                              {holder.email}
                            </Link>
                          ) : (
                            holder.email
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </PageBody>
  );
}
