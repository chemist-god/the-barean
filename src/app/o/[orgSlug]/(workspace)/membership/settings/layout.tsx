import { PageBody } from "@/components/patterns/page-body";
import { PageHeader } from "@/components/patterns/page-header";
import { RouteTabs } from "@/components/patterns/route-tabs";
import { ForbiddenState } from "@/components/patterns/states";
import { pageTenant } from "@/components/shells/tenant-gate";
import { can } from "@/server/shell-context";

export default async function MembershipSettingsLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ orgSlug: string }>;
}) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  const { caller, orgSlug } = result.tenant;
  const base = `/o/${orgSlug}/membership/settings`;
  const tabs = [
    can(caller, "membership_setting.update") ? { href: base, label: "Statistics", exact: true } : null,
    can(caller, "transfer_type.define") ? { href: `${base}/transfers`, label: "Transfers" } : null,
    can(caller, "achievement_type.define") ? { href: `${base}/achievements`, label: "Achievements" } : null,
  ].filter((t) => t !== null);

  return (
    <PageBody className="gap-5">
      <PageHeader
        title="Membership settings"
        description="How your church groups its statistics, and the transfers and achievements it records."
      />
      {tabs.length === 0 ? (
        <ForbiddenState />
      ) : (
        <>
          {tabs.length > 1 ? <RouteTabs label="Settings sections" tabs={tabs} /> : null}
          {children}
        </>
      )}
    </PageBody>
  );
}
