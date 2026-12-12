import { ApiFailureState } from "@/components/patterns/api-failure";
import { Notice } from "@/components/patterns/form-error";
import { PageBody } from "@/components/patterns/page-body";
import { PageHeader } from "@/components/patterns/page-header";
import { RouteTabs } from "@/components/patterns/route-tabs";
import { StatusBadge } from "@/components/patterns/status-badge";
import { pageTenant } from "@/components/shells/tenant-gate";
import { getUnit, unitTree } from "@/features/units/api";
import { UnitActions } from "@/features/units/components/unit-actions";
import { displayClassification, findUnit, flattenTree, subtreeIds } from "@/features/units/view-models";
import { holdsForUnit } from "@/lib/nav-model";
import { can } from "@/server/shell-context";

export default async function UnitLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ orgSlug: string; unitId: string }>;
}) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  const { caller, orgSlug } = result.tenant;
  const { unitId } = await params;
  const [unit, tree] = await Promise.all([getUnit(unitId), unitTree(true)]);
  if (!unit.ok) {
    return (
      <PageBody>
        <ApiFailureState failure={unit} notFoundTitle="We couldn't find this unit" />
      </PageBody>
    );
  }

  const located = tree.ok ? findUnit(tree.data.items, unitId) : null;
  // Moving needs unit.update organization-wide; targets exclude this subtree and archived units.
  const moveTargets =
    tree.ok && located && can(caller, "unit.update")
      ? flattenTree(tree.data.items)
          .filter(({ unit: u }) => u.status === "ACTIVE" && !subtreeIds(located.unit).has(u.id))
          .map(({ unit: u, path }) => ({ id: u.id, label: [...path, u.name].join(" / ") }))
      : null;
  const base = `/o/${orgSlug}/units/${unitId}`;
  const archived = unit.data.status === "ARCHIVED";

  return (
    <PageBody>
      <PageHeader
        eyebrow={located && located.path.length > 0 ? located.path.join(" / ") : "Unit"}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {unit.data.name}
            <StatusBadge kind="unit" status={unit.data.status} />
          </span>
        }
        description={displayClassification(unit.data.classification)}
        inlineActions
        actions={
          <UnitActions
            orgSlug={orgSlug}
            unit={{
              id: unit.data.id,
              name: unit.data.name,
              classification: unit.data.classification,
              parentId: unit.data.parentId,
              archived,
            }}
            canUpdate={holdsForUnit(caller.grants, "unit.update", unitId)}
            canArchive={holdsForUnit(caller.grants, "unit.archive", unitId)}
            canCreate={can(caller, "unit.create")}
            moveTargets={moveTargets}
          />
        }
      />
      {archived ? (
        <Notice tone="neutral">This unit is archived. Its history is shown read-only.</Notice>
      ) : null}
      <RouteTabs
        label="Unit sections"
        tabs={[
          { href: base, label: "Participants", exact: true },
          { href: `${base}/responsibilities`, label: "Responsibilities" },
          { href: `${base}/assignments`, label: "Assignments" },
        ]}
      />
      {children}
    </PageBody>
  );
}
