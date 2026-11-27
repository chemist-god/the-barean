import type { Metadata } from "next";

import { ApiFailureState } from "@/components/patterns/api-failure";
import { Section } from "@/components/patterns/page-header";
import { pageTenant } from "@/components/shells/tenant-gate";
import { unitDefinitions } from "@/features/responsibilities/api";
import { DefinitionsPanel } from "@/features/responsibilities/components/definitions-panel";
import { getUnit } from "@/features/units/api";
import { holdsForUnit } from "@/lib/nav-model";
import { can } from "@/server/shell-context";

export const metadata: Metadata = { title: "Responsibilities" };

export default async function UnitResponsibilitiesPage({
  params,
}: {
  params: Promise<{ orgSlug: string; unitId: string }>;
}) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  const { caller, orgSlug } = result.tenant;
  const { unitId } = await params;
  const [unit, definitions] = await Promise.all([getUnit(unitId), unitDefinitions(unitId, true)]);
  if (!unit.ok) return null;
  if (!definitions.ok) return <ApiFailureState failure={definitions} />;
  const sorted = [...definitions.data.items].sort(
    (a, b) => (a.status === b.status ? a.title.localeCompare(b.title) : a.status === "ACTIVE" ? -1 : 1),
  );

  return (
    <Section title="Positions and functions" description="What people can hold in this unit.">
      <DefinitionsPanel
        orgSlug={orgSlug}
        unitId={unitId}
        definitions={sorted}
        archived={unit.data.status === "ARCHIVED"}
        can={{
          define: holdsForUnit(caller.grants, "responsibility.define", unitId),
          // Editing a permission template is an access administration act.
          editTemplate: can(caller, "access.grant"),
        }}
      />
    </Section>
  );
}
