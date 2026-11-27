import { ArchiveIcon, NetworkIcon, PlusIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ApiFailureState } from "@/components/patterns/api-failure";
import { PageBody } from "@/components/patterns/page-body";
import { PageHeader } from "@/components/patterns/page-header";
import { EmptyState } from "@/components/patterns/states";
import { pageTenant } from "@/components/shells/tenant-gate";
import { Button } from "@/components/ui/button";
import { unitTree } from "@/features/units/api";
import { UnitFormDialog } from "@/features/units/components/unit-form-dialog";
import { UnitTree } from "@/features/units/components/unit-tree";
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

  return (
    <PageBody>
      <PageHeader
        title="Units"
        description="Departments, groups and other parts of your organization, as a tree."
        actions={
          <>
            <Button asChild variant="outline" size="sm">
              <Link href={showArchived ? base : `${base}?archived=1`} aria-pressed={showArchived}>
                <ArchiveIcon aria-hidden />
                {showArchived ? "Hide archived" : "Show archived"}
              </Link>
            </Button>
            {canCreate ? (
              <UnitFormDialog
                orgSlug={orgSlug}
                mode={{ kind: "create", parent: null }}
                trigger={
                  <Button>
                    <PlusIcon aria-hidden /> Create unit
                  </Button>
                }
              />
            ) : null}
          </>
        }
      />
      {!tree.ok ? (
        <ApiFailureState failure={tree} />
      ) : tree.data.items.length === 0 ? (
        <EmptyState icon={NetworkIcon} title="No units yet">
          {canCreate ? "Create the first unit, such as a department." : "Units will appear here once created."}
        </EmptyState>
      ) : (
        <UnitTree orgSlug={orgSlug} nodes={tree.data.items} canCreate={canCreate} />
      )}
    </PageBody>
  );
}
