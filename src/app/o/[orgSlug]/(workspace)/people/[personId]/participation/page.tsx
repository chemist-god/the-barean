import { NetworkIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ApiFailureState } from "@/components/patterns/api-failure";
import { Section } from "@/components/patterns/page-header";
import { EmptyState } from "@/components/patterns/states";
import { StatusBadge } from "@/components/patterns/status-badge";
import { pageTenant } from "@/components/shells/tenant-gate";
import { personParticipations } from "@/features/participation/api";
import { unitTree } from "@/features/units/api";
import { unitNames } from "@/features/units/view-models";
import { formatDate } from "@/lib/format";
import { can } from "@/server/shell-context";

export const metadata: Metadata = { title: "Participation" };

export default async function PersonParticipationPage({
  params,
}: {
  params: Promise<{ orgSlug: string; personId: string }>;
}) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  const { caller, orgSlug } = result.tenant;
  const { personId } = await params;
  const canReadUnits = can(caller, "unit.read");
  const [participations, units] = await Promise.all([
    personParticipations(personId),
    canReadUnits ? unitTree(true) : null,
  ]);
  if (!participations.ok) return <ApiFailureState failure={participations} />;
  // Names are joined from the unit list the caller may read; otherwise we say so.
  const names = units?.ok ? unitNames(units.data.items) : new Map<string, string>();

  const items = [...participations.data.items].sort((a, b) => b.startedAt.localeCompare(a.startedAt));

  return (
    <Section title="Units" description="Units this person participates in, or has asked to join.">
      {items.length === 0 ? (
        <EmptyState icon={NetworkIcon} title="Not part of any unit yet">
          Participation is added from a unit&apos;s Participants tab.
        </EmptyState>
      ) : (
        <ul className="flex flex-col divide-y">
          {items.map((participation) => {
            const name = names.get(participation.unitId);
            return (
              <li
                key={participation.id}
                className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  {name && canReadUnits ? (
                    <Link
                      href={`/o/${orgSlug}/units/${participation.unitId}`}
                      className="font-medium hover:text-primary hover:underline"
                    >
                      {name}
                    </Link>
                  ) : (
                    <span className="font-medium text-muted-foreground">Unit not visible to you</span>
                  )}
                  <p className="text-sm text-muted-foreground">
                    Requested {formatDate(participation.startedAt)}
                    {participation.approvedAt ? ` · approved ${formatDate(participation.approvedAt)}` : ""}
                    {participation.endedAt ? ` · ended ${formatDate(participation.endedAt)}` : ""}
                  </p>
                </div>
                <StatusBadge kind="participation" status={participation.status} />
              </li>
            );
          })}
        </ul>
      )}
    </Section>
  );
}
