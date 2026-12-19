import type { Metadata } from "next";

import { ApiFailureState } from "@/components/patterns/api-failure";
import { pageTenant } from "@/components/shells/tenant-gate";
import { achievementTypes, personAchievements } from "@/features/achievements/api";
import { AchievementsPanel } from "@/features/achievements/components/achievements-panel";
import { can } from "@/server/shell-context";

export const metadata: Metadata = { title: "Achievements" };

export default async function PersonAchievementsPage({
  params,
}: {
  params: Promise<{ orgSlug: string; personId: string }>;
}) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  const { caller, orgSlug } = result.tenant;
  const { personId } = await params;
  const canAward = can(caller, "achievement.award");
  const [list, types] = await Promise.all([personAchievements(personId), canAward ? achievementTypes() : null]);
  if (!list.ok) return <ApiFailureState failure={list} />;
  return (
    <AchievementsPanel
      orgSlug={orgSlug}
      personId={personId}
      items={list.data.items}
      types={types && types.ok ? types.data.items : []}
      canAward={canAward}
      canDefine={can(caller, "achievement_type.define")}
    />
  );
}
