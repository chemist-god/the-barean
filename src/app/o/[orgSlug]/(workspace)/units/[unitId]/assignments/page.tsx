import type { Metadata } from "next";

import { ApiFailureState } from "@/components/patterns/api-failure";
import { Section } from "@/components/patterns/page-header";
import { pageTenant } from "@/components/shells/tenant-gate";
import { unitParticipations } from "@/features/participation/api";
import { unitAssignments, unitDefinitions } from "@/features/responsibilities/api";
import { AssignmentsPanel } from "@/features/responsibilities/components/assignments-panel";
import { getUnit } from "@/features/units/api";
import { formatDate } from "@/lib/format";
import { holdsForUnit } from "@/lib/nav-model";
import { personNames } from "@/server/people-names";
import { can } from "@/server/shell-context";

export const metadata: Metadata = { title: "Assignments" };

export default async function UnitAssignmentsPage({
  params,
}: {
  params: Promise<{ orgSlug: string; unitId: string }>;
}) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  const { caller, orgSlug } = result.tenant;
  const { unitId } = await params;
  const [unit, assignments, definitions, participations] = await Promise.all([
    getUnit(unitId),
    unitAssignments(unitId),
    unitDefinitions(unitId, true),
    unitParticipations(unitId),
  ]);
  if (!unit.ok) return null;
  if (!assignments.ok) return <ApiFailureState failure={assignments} />;

  const participationPerson = new Map(
    participations.ok ? participations.data.items.map((p) => [p.id, p.personId] as const) : [],
  );
  const names = can(caller, "person.read")
    ? await personNames(participationPerson.values())
    : new Map<string, string>();
  const holder = (participationId: string) => {
    const personId = participationPerson.get(participationId);
    return (personId && names.get(personId)) || "Person not visible to you";
  };
  const defs = new Map(definitions.ok ? definitions.data.items.map((d) => [d.id, d] as const) : []);

  const rows = [...assignments.data.items]
    .sort((a, b) => b.assignedAt.localeCompare(a.assignedAt))
    .map((a) => ({
      id: a.id,
      holder: holder(a.participationId),
      title: defs.get(a.definitionId)?.title ?? "Responsibility",
      kind: defs.get(a.definitionId)?.kind ?? null,
      status: a.status,
      when:
        a.status === "ACTIVE"
          ? `since ${formatDate(a.assignedAt)}`
          : `${formatDate(a.assignedAt)} to ${formatDate(a.endedAt)}`,
    }));

  const definitionOptions = definitions.ok
    ? definitions.data.items
        .filter((d) => d.status === "ACTIVE")
        .map((d) => ({
          id: d.id,
          label: d.title,
          hint: d.eligibility === "ACTIVE_MEMBERSHIP" ? "active members only" : undefined,
        }))
    : [];
  const participantOptions = participations.ok
    ? participations.data.items
        .filter((p) => p.status === "ACTIVE")
        .map((p) => ({ id: p.id, label: names.get(p.personId) ?? "Person not visible to you" }))
    : [];

  return (
    <Section title="Assignments" description="Who holds which position or function in this unit.">
      <AssignmentsPanel
        orgSlug={orgSlug}
        rows={rows}
        definitions={definitionOptions}
        participants={participantOptions}
        archived={unit.data.status === "ARCHIVED"}
        can={{
          assign: holdsForUnit(caller.grants, "responsibility.assign", unitId),
          revoke: holdsForUnit(caller.grants, "responsibility.revoke", unitId),
        }}
      />
    </Section>
  );
}
