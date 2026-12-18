import type { Metadata } from "next";

import { ApiFailureState } from "@/components/patterns/api-failure";
import { PageBody } from "@/components/patterns/page-body";
import { PageHeader } from "@/components/patterns/page-header";
import { pageTenant } from "@/components/shells/tenant-gate";
import { directory, savedViews } from "@/features/membership-insights/api";
import { DirectoryView } from "@/features/membership-insights/components/directory-view";
import { scopeOptions } from "@/features/membership-insights/options";
import { parseDirectoryFilters } from "@/features/membership-insights/schemas";
import { can } from "@/server/shell-context";

export const metadata: Metadata = { title: "Directory" };

export default async function DirectoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  const { caller, orgSlug } = result.tenant;
  // Search terms never come from the URL (names and phone numbers stay out of it).
  const filters = parseDirectoryFilters(await searchParams);
  delete filters.search;
  const [first, views, options] = await Promise.all([
    directory(filters),
    savedViews(),
    scopeOptions(caller, "directory"),
  ]);

  if (!first.ok) {
    return (
      <PageBody>
        <PageHeader title="Directory" description="Everyone on record: members, registrations and people who are not members." />
        <ApiFailureState failure={first} />
      </PageBody>
    );
  }

  const base = `/o/${orgSlug}`;
  return (
    <PageBody>
      <DirectoryView
        scope={{ orgSlug, organizationId: caller.organization.id, sessionId: caller.sessionId }}
        initialFilters={filters}
        initialPage={first.data}
        options={options}
        views={views.ok ? views.data.items : null}
        can={{
          register: can(caller, "membership.register"),
          export: can(caller, "person.export"),
          readMembership: can(caller, "membership.read"),
        }}
        hrefs={{
          message: can(caller, "message.send") ? `${base}/messaging/new` : undefined,
          addPerson: can(caller, "person.create") ? `${base}/people/new` : undefined,
          import:
            can(caller, "person.import") && can(caller, "person.create")
              ? `${base}/membership/directory/import`
              : undefined,
          map:
            can(caller, "membership_insight.read") || can(caller, "person_location.read")
              ? `${base}/membership/directory/map`
              : undefined,
        }}
      />
    </PageBody>
  );
}
