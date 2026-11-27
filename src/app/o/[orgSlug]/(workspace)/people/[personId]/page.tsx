import type { Metadata } from "next";
import Link from "next/link";

import { DetailList } from "@/components/patterns/misc";
import { Section } from "@/components/patterns/page-header";
import { StatusBadge } from "@/components/patterns/status-badge";
import { pageTenant } from "@/components/shells/tenant-gate";
import { membershipHistory } from "@/features/membership/api";
import { currentMembership } from "@/features/membership/view-models";
import { getPerson } from "@/features/people/api";
import { formatDateTime } from "@/lib/format";
import { can } from "@/server/shell-context";

export const metadata: Metadata = { title: "Person" };

export default async function PersonOverviewPage({
  params,
}: {
  params: Promise<{ orgSlug: string; personId: string }>;
}) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  const { caller, orgSlug } = result.tenant;
  const { personId } = await params;
  const [person, history] = await Promise.all([
    getPerson(personId),
    can(caller, "membership.read") ? membershipHistory(personId) : null,
  ]);
  if (!person.ok) return null; // the layout renders the failure

  const current = history?.ok ? currentMembership(history.data.items) : null;
  const base = `/o/${orgSlug}/people/${personId}`;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <Section title="Details">
        <DetailList
          items={[
            { label: "Full name", value: person.data.fullName },
            { label: "Phone", value: person.data.phone ?? "Not recorded" },
            { label: "Recorded", value: formatDateTime(person.data.createdAt) },
            { label: "Last updated", value: formatDateTime(person.data.updatedAt) },
          ]}
        />
        <p className="mt-4 text-xs text-muted-foreground">
          Editing person details is not available in this pilot.
        </p>
      </Section>
      <Section title="Membership">
        {!history ? (
          <p className="text-sm text-muted-foreground">Your access does not include memberships.</p>
        ) : !history.ok ? (
          <p className="text-sm text-muted-foreground">Membership is not available right now.</p>
        ) : current ? (
          <div className="flex flex-col items-start gap-3">
            <StatusBadge kind="membership" status={current.status} />
            <Link href={`${base}/membership`} className="text-sm font-medium text-primary hover:underline">
              View membership and history
            </Link>
          </div>
        ) : (
          <div className="flex flex-col items-start gap-3">
            <p className="text-sm text-muted-foreground">No membership or registration recorded.</p>
            <Link href={`${base}/membership`} className="text-sm font-medium text-primary hover:underline">
              Go to membership
            </Link>
          </div>
        )}
      </Section>
    </div>
  );
}
