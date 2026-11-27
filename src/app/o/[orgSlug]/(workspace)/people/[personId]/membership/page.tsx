import type { Metadata } from "next";

import { ApiFailureState } from "@/components/patterns/api-failure";
import { Timeline, type TimelineEvent } from "@/components/patterns/misc";
import { Section } from "@/components/patterns/page-header";
import { statusLabel } from "@/components/patterns/status-badge";
import { pageTenant } from "@/components/shells/tenant-gate";
import { membershipHistory } from "@/features/membership/api";
import { MembershipPanel } from "@/features/membership/components/membership-panel";
import {
  currentMembership,
  membershipActions,
  sortHistory,
} from "@/features/membership/view-models";
import { getPerson } from "@/features/people/api";
import { formatDateTime } from "@/lib/format";
import { can } from "@/server/shell-context";

export const metadata: Metadata = { title: "Membership" };

export default async function PersonMembershipPage({
  params,
}: {
  params: Promise<{ orgSlug: string; personId: string }>;
}) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  const { caller, orgSlug } = result.tenant;
  const { personId } = await params;
  const [person, history] = await Promise.all([getPerson(personId), membershipHistory(personId)]);
  if (!person.ok) return null; // the layout renders the failure
  if (!history.ok) return <ApiFailureState failure={history} />;

  const current = currentMembership(history.data.items);
  const events: TimelineEvent[] = sortHistory(history.data.items).flatMap((membership) => {
    const items: TimelineEvent[] = [
      { key: `${membership.id}-r`, title: "Registration recorded", at: formatDateTime(membership.startedAt) },
    ];
    if (membership.approvedAt) {
      items.unshift({
        key: `${membership.id}-a`,
        title: "Approved as member",
        at: formatDateTime(membership.approvedAt),
        detail: membership.memberCode ? `Member code ${membership.memberCode}` : undefined,
      });
    }
    if (membership.endedAt) {
      items.unshift({
        key: `${membership.id}-e`,
        title: membership.approvedAt ? "Membership ended" : "Registration ended without approval",
        at: formatDateTime(membership.endedAt),
      });
    }
    return items;
  });

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <Section
        title="Current state"
        description={current ? statusLabel("membership", current.status) : "No relationship yet"}
      >
        <MembershipPanel
          orgSlug={orgSlug}
          personId={personId}
          personName={person.data.fullName}
          current={current}
          actions={membershipActions(current, (action) => can(caller, action))}
          dates={{
            started: formatDateTime(current?.startedAt),
            approved: formatDateTime(current?.approvedAt),
            ended: formatDateTime(current?.endedAt),
          }}
        />
      </Section>
      <Section title="History">
        {events.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing has been recorded yet.</p>
        ) : (
          <Timeline events={events} />
        )}
      </Section>
    </div>
  );
}
