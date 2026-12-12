import { NetworkIcon, PlusIcon } from "lucide-react";
import type { Metadata } from "next";

import { ApiFailureState } from "@/components/patterns/api-failure";
import { PageBody } from "@/components/patterns/page-body";
import { PageHeader } from "@/components/patterns/page-header";
import { EmptyState } from "@/components/patterns/states";
import { pageTenant } from "@/components/shells/tenant-gate";
import { Button } from "@/components/ui/button";
import { unitTree } from "@/features/units/api";
import { UnitFormDialog } from "@/features/units/components/unit-form-dialog";
import { UnitTree } from "@/features/units/components/unit-tree";
import { UnitsOptionsMenu } from "@/features/units/components/units-options-menu";
import { can } from "@/server/shell-context";

export const metadata: Metadata = { title: "Units" };

export default async function UnitsPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<{ archived?: string }>;
}) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  const { caller, orgSlug } = result.tenant;
  const showArchived = (await searchParams).archived === "1";
  const tree = await unitTree(showArchived);
  const canCreate = can(caller, "unit.create");
  const base = `/o/${orgSlug}/units`;
  const createUnit = canCreate ? (
    <UnitFormDialog
      orgSlug={orgSlug}
      mode={{ kind: "create", parent: null }}
      trigger={
        <Button size="sm" className="h-8 px-2.5">
          <PlusIcon aria-hidden /> Create unit
        </Button>
      }
    />
  ) : null;

  return (
    <PageBody>
      <PageHeader
        title="Units"
        description="Departments, groups and other parts of your organization, as a tree."
        inlineActions
        actions={
          <>
            {createUnit}
            <UnitsOptionsMenu showArchived={showArchived} href={showArchived ? base : `${base}?archived=1`} />
          </>
        }
      />
      {!tree.ok ? (
        <ApiFailureState failure={tree} />
      ) : tree.data.items.length === 0 ? (
        <EmptyState icon={NetworkIcon} title={showArchived ? "No units yet" : "No active units"}>
          {showArchived
            ? canCreate
              ? "Create the first unit, such as a department."
              : "Units will appear here once created."
            : "Nothing active is in the tree. Create a unit, or open the menu to include archived ones."}
        </EmptyState>
      ) : (
        <UnitTree orgSlug={orgSlug} nodes={tree.data.items} canCreate={canCreate} showArchived={showArchived} />
      )}
    </PageBody>
  );
}
