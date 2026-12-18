import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { ApiFailureState } from "@/components/patterns/api-failure";
import { Notice } from "@/components/patterns/form-error";
import { PageBody } from "@/components/patterns/page-body";
import { PageHeader, Section } from "@/components/patterns/page-header";
import { ForbiddenState } from "@/components/patterns/states";
import { pageTenant } from "@/components/shells/tenant-gate";
import { Button } from "@/components/ui/button";
import { membershipOverview, membershipSettings, membershipTrend } from "@/features/membership-insights/api";
import { FilterScope } from "@/features/membership-insights/components/filter-scope";
import {
  AgeGroupBars,
  DistributionList,
  FiguresLedger,
  unitRows,
} from "@/features/membership-insights/components/overview-sections";
import { TrendChart } from "@/features/membership-insights/components/trend-chart";
import { scopeOptions } from "@/features/membership-insights/options";
import {
  filtersQuery,
  parseDirectoryFilters,
  scopeOf,
  withQuery,
  type MembershipOverview,
} from "@/features/membership-insights/schemas";
import { formatCount, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { can } from "@/server/shell-context";

export const metadata: Metadata = { title: "Membership" };

type Search = Record<string, string | string[] | undefined>;

export default async function MembershipOverviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<Search>;
}) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  const { caller, orgSlug } = result.tenant;
  const base = `/o/${orgSlug}/membership`;

  if (!can(caller, "membership_insight.read")) {
    // The workspace's first screen the caller can use.
    if (can(caller, "person.read")) redirect(`${base}/directory`);
    if (can(caller, "membership.read")) redirect(`${base}/approvals`);
    return (
      <PageBody>
        <PageHeader title="Membership" />
        <ForbiddenState />
      </PageBody>
    );
  }

  const raw = await searchParams;
  const filters = scopeOf(parseDirectoryFilters(raw));
  const monthsRaw = Number(Array.isArray(raw.months) ? raw.months[0] : raw.months);
  const months = [6, 12, 24].includes(monthsRaw) ? monthsRaw : 12;

  const [overview, trend, settings, options] = await Promise.all([
    membershipOverview(filters),
    membershipTrend(filters, months),
    membershipSettings(),
    scopeOptions(caller, "insights"),
  ]);

  const canDirectory = can(caller, "person.read");
  const directoryHref = (extra: Record<string, string>) =>
    withQuery(`${base}/directory`, filtersQuery({ ...filters, ...extra }));
  const canSettings = can(caller, "membership_setting.update");
  const ageLinks = canDirectory && can(caller, "person_detail.read");
  const drill = (unitId: string) => withQuery(base, filtersQuery({ ...filters, unitId }));

  return (
    <PageBody className="gap-5 lg:gap-6">
      <PageHeader
        title="Membership"
        description="Who belongs, how the church is growing, and where members serve. Counts only: no names or dates of birth on this page."
      />

      {settings.ok && settings.data.isDefault && canSettings ? (
        <Notice tone="info">
          Age groups and groupings use the starting defaults.{" "}
          <Link href={`${base}/settings`} className="font-medium underline underline-offset-4">
            Set your church&rsquo;s own
          </Link>{" "}
          so these figures match how you count.
        </Notice>
      ) : null}

      <FilterScope filters={filters} options={options} months={months}>
        {!overview.ok ? (
          <ApiFailureState failure={overview} />
        ) : (
          <>
            <FiguresLedger
              figures={overview.data.figures}
              links={{
                approvals: can(caller, "membership.read") ? `${base}/approvals` : undefined,
                notMembers: canDirectory ? directoryHref({ membership: "NOT_MEMBER" }) : undefined,
                active: canDirectory ? directoryHref({ membership: "ACTIVE" }) : undefined,
              }}
            />

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:gap-5">
              <div className="flex min-w-0 flex-col gap-4 lg:gap-5">
                <Section
                  title="Membership over time"
                  description={`Active members at each month end, last ${months} months`}
                  className="min-w-0 rounded-[14px]"
                >
                  {trend.ok ? (
                    <TrendChart points={trend.data.points} title={`Membership over the last ${months} months`} />
                  ) : (
                    <ApiFailureState failure={trend} />
                  )}
                </Section>
                <Leadership rows={overview.data.distribution.leadership} />
              </div>
              <Section
                title="Age groups"
                description="Active members by your church's age groups"
                className="min-w-0 rounded-[14px]"
                actions={
                  canSettings ? (
                    <Button asChild variant="ghost" size="sm" className="text-muted-foreground">
                      <Link href={`${base}/settings`}>Edit groups</Link>
                    </Button>
                  ) : null
                }
              >
                <AgeGroupBars
                  groups={overview.data.figures.ageGroups}
                  unknown={overview.data.figures.unknownAge}
                  hrefFor={ageLinks ? (id) => directoryHref({ membership: "ACTIVE", ageGroup: id }) : undefined}
                />
                {overview.data.figures.joinedThisMonth > 0 ? (
                  <div className="mt-4 border-t pt-3">
                    <h3 className="text-xs font-medium text-muted-foreground">Joined this month</h3>
                    <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                      {overview.data.figures.joinedThisMonthByAgeGroup
                        .filter((g) => g.count > 0)
                        .map((g) => (
                          <li key={g.id}>
                            {g.label} <span className="font-semibold tabular-nums">{formatCount(g.count)}</span>
                          </li>
                        ))}
                    </ul>
                  </div>
                ) : null}
              </Section>
            </div>

            <Distribution
              overview={overview.data}
              grouped={
                settings.ok &&
                (settings.data.groupings.structureClassifications.length > 0 ||
                  settings.data.groupings.groupClassifications.length > 0)
              }
              drill={drill}
              canSettings={canSettings}
              settingsHref={`${base}/settings`}
            />

            <p className="text-xs text-muted-foreground">
              Figures as of {formatDateTime(overview.data.generatedAt)}. A member counts once in each unit they take part in.
            </p>
          </>
        )}
      </FilterScope>
    </PageBody>
  );
}

function Leadership({ rows }: { rows: MembershipOverview["distribution"]["leadership"] }) {
  return (
    <Section title="Leadership" description="Members holding each position or function" className="min-w-0 flex-1 rounded-[14px]">
      <DistributionList
        rows={rows.map((l) => ({
          key: `${l.kind}:${l.title}`,
          label: l.title,
          hint: l.kind === "POSITION" ? "Position" : "Function",
          value: l.total,
        }))}
        empty="No positions or functions are held yet."
        showClassification
      />
    </Section>
  );
}

function Distribution({
  overview,
  grouped,
  drill,
  canSettings,
  settingsHref,
}: {
  overview: MembershipOverview;
  grouped: boolean;
  drill: (unitId: string) => string;
  canSettings: boolean;
  settingsHref: string;
}) {
  const { structure, groups, other } = overview.distribution;

  const hint = canSettings ? (
    <>
      Choose which unit classifications count as structure or groups in{" "}
      <Link href={settingsHref} className="font-medium text-primary underline-offset-4 hover:underline">
        Settings
      </Link>
      .
    </>
  ) : (
    "Your administrator has not grouped units yet."
  );

  const sections = grouped
    ? [
        { title: "Structure", description: "Areas, districts, locals and branches", rows: unitRows(structure), empty: hint },
        { title: "Church groups", description: "Departments and ministries", rows: unitRows(groups), empty: hint },
      ]
    : [{ title: "Units", description: "Active members taking part in each unit", rows: unitRows(other), empty: "No units have members yet." }];

  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-4 lg:gap-5",
        grouped && "md:grid-cols-2",
        // Three cards at tablet width: the last one takes the whole second row.
        grouped && other.length > 0 && "max-xl:[&>:last-child]:md:col-span-2 xl:grid-cols-3",
      )}
    >
      {sections.map((s) => (
        <Section key={s.title} title={s.title} description={s.description} className="min-w-0 rounded-[14px]">
          <DistributionList rows={s.rows} empty={s.empty} hrefFor={drill} showClassification />
        </Section>
      ))}
      {grouped && other.length > 0 ? (
        <Section title="Other units" description="Not in a grouping" className="min-w-0 rounded-[14px]">
          <DistributionList rows={unitRows(other)} empty={null} hrefFor={drill} showClassification />
        </Section>
      ) : null}
    </div>
  );
}
