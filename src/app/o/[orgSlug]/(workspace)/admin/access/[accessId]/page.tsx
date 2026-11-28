import type { Metadata } from "next";
import Link from "next/link";

import { ApiFailureState } from "@/components/patterns/api-failure";
import { DetailList } from "@/components/patterns/misc";
import { PageBody } from "@/components/patterns/page-body";
import { PageHeader, Section } from "@/components/patterns/page-header";
import { StatusBadge } from "@/components/patterns/status-badge";
import { pageTenant } from "@/components/shells/tenant-gate";
import { getAccess, listPresets } from "@/features/access/api";
import { ApplyPresetDialog } from "@/features/access/components/apply-preset";
import { presetGrantsToCreate } from "@/features/access/schemas";
import {
  GrantDialog,
  GrantList,
  LinkPersonActions,
  StatusActions,
  type GrantView,
} from "@/features/access/components/access-detail";
import { getPerson } from "@/features/people/api";
import { unitTree } from "@/features/units/api";
import { flattenTree, unitNames } from "@/features/units/view-models";
import { formatDate, formatDateTime } from "@/lib/format";
import { can } from "@/server/shell-context";

export const metadata: Metadata = { title: "Account" };

export default async function AccessDetailPage({
  params,
}: {
  params: Promise<{ orgSlug: string; accessId: string }>;
}) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  const { caller, orgSlug } = result.tenant;
  const { accessId } = await params;
  const access = await getAccess(accessId);
  if (!access.ok) {
    return (
      <PageBody>
        <ApiFailureState failure={access} notFoundTitle="We couldn't find this account" />
      </PageBody>
    );
  }
  const item = access.data;
  const [units, person, presets] = await Promise.all([
    can(caller, "unit.read") ? unitTree(true) : null,
    item.personId && can(caller, "person.read") ? getPerson(item.personId) : null,
    can(caller, "access.grant") && can(caller, "access.read") ? listPresets() : null,
  ]);
  const names = units?.ok ? unitNames(units.data.items) : new Map<string, string>();
  const unitOptions = units?.ok
    ? flattenTree(units.data.items)
        .filter(({ unit }) => unit.status === "ACTIVE")
        .map(({ unit, path }) => ({ id: unit.id, label: [...path, unit.name].join(" / ") }))
    : null;

  const toView = (grant: (typeof item.grants)[number]): GrantView => ({
    id: grant.id,
    action: grant.action,
    unitId: grant.unitId,
    unitName: grant.unitId ? (names.get(grant.unitId) ?? null) : null,
    source: grant.source,
    granted: formatDate(grant.grantedAt),
  });
  const live = item.grants.filter((g) => g.revokedAt === null);
  const direct = live.filter((g) => g.source === "DIRECT").map(toView);
  const derived = live.filter((g) => g.source === "RESPONSIBILITY").map(toView);
  const revoked = item.grants.filter((g) => g.revokedAt !== null);
  const canGrant = can(caller, "access.grant");
  const self = item.userId === caller.userId;
  const scope = { orgSlug, organizationId: caller.organization.id, sessionId: caller.sessionId };
  const personName = person?.ok ? person.data.fullName : null;

  return (
    <PageBody>
      <PageHeader
        eyebrow="Account"
        title={
          <span className="flex flex-wrap items-center gap-3 break-all">
            {item.email}
            <StatusBadge kind="access" status={item.status} />
          </span>
        }
        description={self ? "This is your own account. You cannot change your own access." : undefined}
        actions={
          canGrant && !self ? (
            <div className="flex flex-wrap gap-2">
              {presets?.ok && presets.data.items.length > 0 ? (
                <ApplyPresetDialog
                  orgSlug={orgSlug}
                  accessId={item.id}
                  email={item.email}
                  presets={presets.data.items}
                  toCreate={Object.fromEntries(
                    presets.data.items.map((preset) => [preset.key, presetGrantsToCreate(preset, item)]),
                  )}
                />
              ) : null}
              <StatusActions scope={scope} accessId={item.id} email={item.email} status={item.status} />
            </div>
          ) : null
        }
      />
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Section title="Account">
          <div className="flex flex-col gap-4">
            <DetailList
              items={[
                { label: "Email (not verified)", value: item.email },
                { label: "Added", value: formatDateTime(item.createdAt) },
                {
                  label: "Linked person",
                  value: item.personId ? (
                    personName ? (
                      <Link href={`/o/${orgSlug}/people/${item.personId}`} className="text-primary hover:underline">
                        {personName}
                      </Link>
                    ) : (
                      "Linked (not visible to you)"
                    )
                  ) : (
                    "Not linked"
                  ),
                },
              ]}
            />
            {canGrant && !self ? (
              <LinkPersonActions
                scope={scope}
                accessId={item.id}
                linked={item.personId !== null}
                linkedName={personName}
                canSearch={can(caller, "person.read")}
              />
            ) : null}
          </div>
        </Section>
        <div className="flex flex-col gap-6">
          <Section
            title="Direct grants"
            description="Given to this account by an administrator."
            actions={canGrant && !self ? <GrantDialog scope={scope} accessId={item.id} units={unitOptions} /> : null}
          >
            <GrantList scope={scope} accessId={item.id} grants={direct} canRevoke={canGrant && !self} />
          </Section>
          <Section
            title="From responsibilities"
            description="Follow the linked person's positions and functions. Revoke the assignment to remove them."
          >
            <GrantList scope={scope} accessId={item.id} grants={derived} canRevoke={false} />
          </Section>
          {revoked.length > 0 ? (
            <details className="rounded-xl border bg-card px-4 py-3">
              <summary className="cursor-pointer text-sm font-medium">Revoked grants ({revoked.length})</summary>
              <ul className="mt-3 flex flex-col gap-1 text-sm text-muted-foreground">
                {revoked.map((grant) => (
                  <li key={grant.id}>
                    <code className="font-mono">{grant.action}</code> · revoked {formatDate(grant.revokedAt)}
                  </li>
                ))}
              </ul>
            </details>
          ) : null}
        </div>
      </div>
    </PageBody>
  );
}
