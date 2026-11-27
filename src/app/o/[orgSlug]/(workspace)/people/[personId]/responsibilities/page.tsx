import { BriefcaseIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ApiFailureState } from "@/components/patterns/api-failure";
import { Notice } from "@/components/patterns/form-error";
import { Section } from "@/components/patterns/page-header";
import { EmptyState } from "@/components/patterns/states";
import { StatusBadge } from "@/components/patterns/status-badge";
import { Badge } from "@/components/reui/badge";
import { pageTenant } from "@/components/shells/tenant-gate";
import { personParticipations } from "@/features/participation/api";
import { unitAssignments, unitDefinitions } from "@/features/responsibilities/api";
import { unitTree } from "@/features/units/api";
import { unitNames } from "@/features/units/view-models";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Responsibilities" };

/**
 * There is no per-person assignment endpoint. Responsibilities are derived
 * from this person's participations: for each unit, the unit's assignments
 * filtered to those participations, titled from the unit's definitions.
 */
export default async function PersonResponsibilitiesPage({
  params,
}: {
  params: Promise<{ orgSlug: string; personId: string }>;
}) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  const { orgSlug } = result.tenant;
  const { personId } = await params;
  const participations = await personParticipations(personId);
  if (!participations.ok) return <ApiFailureState failure={participations} />;

  const byUnit = new Map<string, Set<string>>();
  for (const participation of participations.data.items) {
    const set = byUnit.get(participation.unitId) ?? new Set<string>();
    set.add(participation.id);
    byUnit.set(participation.unitId, set);
  }
  const unitIds = [...byUnit.keys()];
  const [units, ...perUnit] = await Promise.all([
    unitTree(true),
    ...unitIds.map((unitId) => Promise.all([unitAssignments(unitId), unitDefinitions(unitId, true)])),
  ]);
  const names = units.ok ? unitNames(units.data.items) : new Map<string, string>();

  let hidden = 0;
  const rows = unitIds.flatMap((unitId, index) => {
    const [assignments, definitions] = perUnit[index];
    if (!assignments.ok || !definitions.ok) {
      hidden += 1;
      return [];
    }
    const titles = new Map(definitions.data.items.map((d) => [d.id, d]));
    const mine = byUnit.get(unitId)!;
    return assignments.data.items
      .filter((assignment) => mine.has(assignment.participationId))
      .map((assignment) => ({ assignment, definition: titles.get(assignment.definitionId), unitId }));
  });
  rows.sort((a, b) => b.assignment.assignedAt.localeCompare(a.assignment.assignedAt));

  return (
    <Section title="Positions and functions" description="Held through this person's unit participation.">
      <div className="flex flex-col gap-4">
        {hidden > 0 ? (
          <Notice tone="neutral">
            Responsibilities in {hidden} {hidden === 1 ? "unit are" : "units are"} not visible with
            your access.
          </Notice>
        ) : null}
        {rows.length === 0 ? (
          <EmptyState icon={BriefcaseIcon} title="No responsibilities recorded">
            Positions and functions are assigned from a unit&apos;s Assignments tab, to people who
            participate in that unit.
          </EmptyState>
        ) : (
          <ul className="flex flex-col divide-y">
            {rows.map(({ assignment, definition, unitId }) => (
              <li
                key={assignment.id}
                className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="font-medium">{definition?.title ?? "Responsibility"}</p>
                  <p className="text-sm text-muted-foreground">
                    <Link href={`/o/${orgSlug}/units/${unitId}`} className="hover:text-primary hover:underline">
                      {names.get(unitId) ?? "Unit"}
                    </Link>{" "}
                    · assigned {formatDate(assignment.assignedAt)}
                    {assignment.endedAt ? ` · ended ${formatDate(assignment.endedAt)}` : ""}
                  </p>
                </div>
                <div className="flex gap-2">
                  {definition ? (
                    <Badge variant="primary-light">{definition.kind === "POSITION" ? "Position" : "Function"}</Badge>
                  ) : null}
                  <StatusBadge kind="assignment" status={assignment.status} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Section>
  );
}
