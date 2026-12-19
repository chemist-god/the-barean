import type { Metadata } from "next";

import { ApiFailureState } from "@/components/patterns/api-failure";
import { ForbiddenState } from "@/components/patterns/states";
import { pageTenant } from "@/components/shells/tenant-gate";
import { achievementTypes } from "@/features/achievements/api";
import { AchievementTypesManager } from "@/features/achievements/components/achievement-types-manager";
import { can } from "@/server/shell-context";

export const metadata: Metadata = { title: "Achievement settings" };

export default async function AchievementSettingsPage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  const { caller, orgSlug } = result.tenant;
  if (!can(caller, "achievement_type.define")) return <ForbiddenState />;
  const types = await achievementTypes(true);
  if (!types.ok) return <ApiFailureState failure={types} />;
  return <AchievementTypesManager orgSlug={orgSlug} types={types.data.items} />;
}
