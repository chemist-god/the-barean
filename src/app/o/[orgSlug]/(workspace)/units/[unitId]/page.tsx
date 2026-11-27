import type { Metadata } from "next";

import { ApiFailureState } from "@/components/patterns/api-failure";
import { Section } from "@/components/patterns/page-header";
import { pageTenant } from "@/components/shells/tenant-gate";
import { unitParticipations } from "@/features/participation/api";
import { ParticipantsPanel } from "@/features/participation/components/participants-panel";
import { unitAssignments } from "@/features/responsibilities/api";
import { getUnit } from "@/features/units/api";
import { formatDate } from "@/lib/format";
import { holdsForUnit } from "@/lib/nav-model";
import { personNames } from "@/server/people-names";
import { can } from "@/server/shell-context";

export const metadata: Metadata = { title: "Participants" };

export default async function UnitParticipantsPage({
  params,
}: {
  params: Promise<{ orgSlug: string; unitId: string }>;
}) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  const { caller, orgSlug } = result.tenant;
  const { unitId } = await params;
  const [unit, participations, assignments] = await Promise.all([
    getUnit(unitId),
    unitParticipations(unitId),
    unitAssignments(unitId, "ACTIVE"),
  ]);
  if (!unit.ok) return null; // the layout renders the failure
  if (!participations.ok) return <ApiFailureState failure={participations} />;

  const readPeople = can(caller, "person.read");
  const names = readPeople
    ? await personNames(participations.data.items.map((p) => p.personId))
    : new Map<string, string>();
  const activeByParticipation = new Map<string, number>();
  if (assignments.ok) {
    for (const assignment of assignments.data.items) {
      activeByParticipation.set(
        assignment.participationId,
        (activeByParticipation.get(assignment.participationId) ?? 0) + 1,
      );
    }
  }

  const order = { PENDING: 0, ACTIVE: 1, INACTIVE: 2 } as const;
  const rows = [...participations.data.items]
    .sort((a, b) => order[a.status] - order[b.status] || b.startedAt.localeCompare(a.startedAt))
    .map((p) => ({
      id: p.id,
      personId: p.personId,
      personName: names.get(p.personId) ?? null,
      status: p.status,
      since:
        p.status === "PENDING"
          ? `Requested ${formatDate(p.startedAt)}`
          : p.status === "ACTIVE"
            ? `Participating since ${formatDate(p.approvedAt ?? p.startedAt)}`
            : `Ended ${formatDate(p.endedAt)}`,
      activeAssignments: assignments.ok ? (activeByParticipation.get(p.id) ?? 0) : null,
    }));

  return (
    <Section title="Participants" description="People who take part in this unit.">
      <ParticipantsPanel
        scope={{ orgSlug, organizationId: caller.organization.id, sessionId: caller.sessionId }}
        unitId={unitId}
        unitName={unit.data.name}
        rows={rows}
        archived={unit.data.status === "ARCHIVED"}
        can={{
          request: holdsForUnit(caller.grants, "participation.request", unitId),
          approve: holdsForUnit(caller.grants, "participation.approve", unitId),
          end: holdsForUnit(caller.grants, "participation.end", unitId),
          searchPeople: readPeople,
          readPeople,
        }}
      />
    </Section>
  );
}
