import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { ApiFailureState } from "@/components/patterns/api-failure";
import { pageTenant } from "@/components/shells/tenant-gate";
import { membershipSettings } from "@/features/membership-insights/api";
import { SettingsEditor } from "@/features/membership-insights/components/settings-editor";
import { unitTree } from "@/features/units/api";
import { displayClassification, flattenTree } from "@/features/units/view-models";
import { can } from "@/server/shell-context";

export const metadata: Metadata = { title: "Membership settings" };

export default async function StatisticsSettingsPage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  const { caller, orgSlug } = result.tenant;
  const base = `/o/${orgSlug}/membership/settings`;
  if (!can(caller, "membership_setting.update")) {
    if (can(caller, "transfer_type.define")) redirect(`${base}/transfers`);
    if (can(caller, "achievement_type.define")) redirect(`${base}/achievements`);
    return null; // the layout shows the refusal
  }
  const [settings, tree] = await Promise.all([
    membershipSettings(),
    can(caller, "unit.read") ? unitTree() : null,
  ]);
  if (!settings.ok) return <ApiFailureState failure={settings} />;

  const counts = new Map<string, number>();
  if (tree?.ok) {
    for (const { unit } of flattenTree(tree.data.items)) {
      if (unit.status !== "ACTIVE") continue;
      counts.set(unit.classification, (counts.get(unit.classification) ?? 0) + 1);
    }
  }
  const { structureClassifications, groupClassifications } = settings.data.groupings;
  for (const c of [...structureClassifications, ...groupClassifications]) if (!counts.has(c)) counts.set(c, 0);
  const classifications = [...counts.entries()]
    .map(([value, units]) => ({ value, label: displayClassification(value), units }))
    .sort((a, b) => b.units - a.units || a.label.localeCompare(b.label));

  return <SettingsEditor orgSlug={orgSlug} settings={settings.data} classifications={classifications} />;
}
