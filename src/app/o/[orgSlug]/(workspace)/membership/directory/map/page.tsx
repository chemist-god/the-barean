import type { Metadata } from "next";

import { ApiFailureState } from "@/components/patterns/api-failure";
import { PageBody } from "@/components/patterns/page-body";
import { PageHeader } from "@/components/patterns/page-header";
import { ForbiddenState } from "@/components/patterns/states";
import { pageTenant } from "@/components/shells/tenant-gate";
import { mapAreas } from "@/features/member-map/api";
import { MemberMapLoader } from "@/features/member-map/components/member-map-loader";
import { ViewSwitch } from "@/features/member-map/components/view-switch";
import { mapQuery, parseMapFilters } from "@/features/member-map/schemas";
import { scopeOptions } from "@/features/membership-insights/options";
import { can } from "@/server/shell-context";

export const metadata: Metadata = { title: "Member map" };

const AREA_CODE = /^GHA(\.\d{3}){1,2}$/;

/**
 * The directory as a map (V04-ADR-047). Area totals need membership_insight.read;
 * people need person_location.read (organization-wide, or a unit's people). The
 * API enforces both; this page only decides what to offer.
 */
export default async function MemberMapPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  const { caller, orgSlug } = result.tenant;
  const raw = await searchParams;
  const filters = parseMapFilters(raw);
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const region = first(raw.region);
  const district = first(raw.district);
  const focus = {
    region: region && AREA_CODE.test(region) && region.split(".").length === 2 ? region : null,
    district: district && AREA_CODE.test(district) && district.split(".").length === 3 ? district : null,
  };
  if (focus.district && !focus.region) focus.region = focus.district.split(".").slice(0, 2).join(".");

  const canAreas = can(caller, "membership_insight.read");
  const canPeople = can(caller, "person_location.read");
  const base = `/o/${orgSlug}`;
  const query = mapQuery(filters);
  const switcher = (
    <ViewSwitch
      current="map"
      listHref={`${base}/membership/directory${query ? `?${query}` : ""}`}
      mapHref={`${base}/membership/directory/map${query ? `?${query}` : ""}`}
    />
  );
  const header = (
    <PageHeader
      title="Member map"
      description="Where the congregation lives, by region and district. Zoom in to a town to see people."
      actions={switcher}
      inlineActions
    />
  );

  if (!canAreas && !canPeople) {
    return (
      <PageBody>
        {header}
        <ForbiddenState />
      </PageBody>
    );
  }

  const [areas, options] = await Promise.all([
    canAreas ? mapAreas(filters) : null,
    // The people endpoint applies the directory's filter rules; the totals, the overview's.
    scopeOptions(caller, canPeople ? "directory" : "insights"),
  ]);
  if (areas && !areas.ok) {
    return (
      <PageBody>
        {header}
        <ApiFailureState failure={areas} />
      </PageBody>
    );
  }

  return (
    <PageBody className="gap-3">
      {header}
      <MemberMapLoader
        scope={{ orgSlug, organizationId: caller.organization.id, sessionId: caller.sessionId }}
        initialFilters={filters}
        initialFocus={focus}
        initialAreas={areas?.ok ? areas.data : null}
        options={options}
        can={{ areas: canAreas, people: canPeople, place: can(caller, "residence.update") }}
        hrefs={{ list: `${base}/membership/directory`, personBase: `${base}/people` }}
      />
    </PageBody>
  );
}
