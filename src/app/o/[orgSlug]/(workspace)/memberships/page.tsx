import { ChevronLeftIcon, ChevronRightIcon, IdCardIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ApiFailureState } from "@/components/patterns/api-failure";
import { PageBody } from "@/components/patterns/page-body";
import { PageHeader } from "@/components/patterns/page-header";
import { RouteTabs } from "@/components/patterns/route-tabs";
import { EmptyState } from "@/components/patterns/states";
import { pageTenant } from "@/components/shells/tenant-gate";
import { Button } from "@/components/ui/button";
import { organizationSummary } from "@/features/dashboard/api";
import { listMemberships } from "@/features/membership/api";
import { MembershipQueue } from "@/features/membership/components/membership-queue";
import { parseMembershipStatus, type MembershipStatus } from "@/features/membership/schemas";
import { formatCount, formatDate } from "@/lib/format";
import { can } from "@/server/shell-context";

export const metadata: Metadata = { title: "Memberships" };

const TABS: { status: MembershipStatus; label: string; empty: string }[] = [
  { status: "PENDING", label: "Awaiting approval", empty: "No registrations are awaiting approval." },
  { status: "ACTIVE", label: "Active", empty: "No active members yet." },
  { status: "INACTIVE", label: "Ended", empty: "No memberships have ended." },
];

export default async function MembershipsPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<{ status?: string | string[]; cursor?: string | string[] }>;
}) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  const { caller, orgSlug } = result.tenant;
  const query = await searchParams;
  const status = parseMembershipStatus(Array.isArray(query.status) ? query.status[0] : query.status);
  const cursor = Array.isArray(query.cursor) ? query.cursor[0] : query.cursor;
  const [page, summary] = await Promise.all([listMemberships({ status, cursor }), organizationSummary()]);
  const base = `/o/${orgSlug}/memberships`;
  const tabHref = (s: MembershipStatus) => (s === "PENDING" ? base : `${base}?status=${s.toLowerCase()}`);
  const counts = summary.ok ? summary.data.memberships : null;
  const countFor = (s: MembershipStatus) =>
    counts ? ` (${formatCount(s === "PENDING" ? counts.pending : s === "ACTIVE" ? counts.active : counts.inactive)})` : "";
  const tab = TABS.find((t) => t.status === status)!;

  return (
    <PageBody>
      <PageHeader
        title="Memberships"
        description="Registrations awaiting approval, active members and ended memberships. A registration is not a membership until approved."
      />
      <RouteTabs
        label="Membership status"
        tabs={TABS.map((t) => ({ href: tabHref(t.status), label: `${t.label}${countFor(t.status)}`, exact: true }))}
        matchSearch
      />
      {!page.ok ? (
        page.problem?.code === "INVALID_CURSOR" ? (
          <EmptyState title="This page link has expired" action={<Button asChild variant="outline"><Link href={tabHref(status)}>Back to the first page</Link></Button>} />
        ) : (
          <ApiFailureState failure={page} />
        )
      ) : page.data.items.length === 0 ? (
        <EmptyState icon={IdCardIcon} title={tab.empty} />
      ) : (
        <>
          <MembershipQueue
            orgSlug={orgSlug}
            can={{
              approve: can(caller, "membership.approve"),
              end: can(caller, "membership.manage"),
              readPeople: can(caller, "person.read"),
            }}
            rows={page.data.items.map((m) => ({
              id: m.id,
              personId: m.personId,
              name: page.data.namesIncluded ? m.fullName : null,
              status: m.status,
              memberCode: m.memberCode,
              when:
                m.status === "PENDING"
                  ? `Registered ${formatDate(m.startedAt)}`
                  : m.status === "ACTIVE"
                    ? `Member since ${formatDate(m.approvedAt ?? m.startedAt)}`
                    : `Ended ${formatDate(m.endedAt)}`,
            }))}
          />
          <nav aria-label="Pages" className="flex justify-end gap-2">
            {cursor ? (
              <Button asChild variant="outline" size="sm">
                <Link href={tabHref(status)}>
                  <ChevronLeftIcon aria-hidden /> First page
                </Link>
              </Button>
            ) : null}
            {page.data.nextCursor ? (
              <Button asChild variant="outline" size="sm">
                <Link
                  href={`${base}?status=${status.toLowerCase()}&cursor=${encodeURIComponent(page.data.nextCursor)}`}
                >
                  Next page <ChevronRightIcon aria-hidden />
                </Link>
              </Button>
            ) : null}
          </nav>
        </>
      )}
    </PageBody>
  );
}
