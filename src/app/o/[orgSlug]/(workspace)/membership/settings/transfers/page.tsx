import type { Metadata } from "next";

import { ApiFailureState } from "@/components/patterns/api-failure";
import { ForbiddenState } from "@/components/patterns/states";
import { pageTenant } from "@/components/shells/tenant-gate";
import { transferTypes } from "@/features/transfers/api";
import { TransferTypesManager } from "@/features/transfers/components/transfer-types-manager";
import { unitTree } from "@/features/units/api";
import { displayClassification, flattenTree } from "@/features/units/view-models";
import { can } from "@/server/shell-context";

export const metadata: Metadata = { title: "Transfer settings" };

export default async function TransferSettingsPage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  const { caller, orgSlug } = result.tenant;
  if (!can(caller, "transfer_type.define")) return <ForbiddenState />;
  const [types, tree] = await Promise.all([transferTypes(true), can(caller, "unit.read") ? unitTree() : null]);
  if (!types.ok) return <ApiFailureState failure={types} />;
  const values = new Set<string>();
  if (tree?.ok) for (const { unit } of flattenTree(tree.data.items)) if (unit.status === "ACTIVE") values.add(unit.classification);
  for (const t of types.data.items) for (const c of [...t.sourceClassifications, ...t.targetClassifications]) values.add(c);
  const classifications = [...values]
    .map((value) => ({ value, label: displayClassification(value) }))
    .sort((a, b) => a.label.localeCompare(b.label));
  return <TransferTypesManager orgSlug={orgSlug} types={types.data.items} classifications={classifications} />;
}
