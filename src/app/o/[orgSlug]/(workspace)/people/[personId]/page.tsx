import type { Metadata } from "next";
import Link from "next/link";

import { DetailList } from "@/components/patterns/misc";
import { Section } from "@/components/patterns/page-header";
import { StatusBadge } from "@/components/patterns/status-badge";
import { pageTenant } from "@/components/shells/tenant-gate";
import { followUps } from "@/features/follow-ups/api";
import { FollowUpList } from "@/features/follow-ups/components/follow-up-list";
import { membershipHistory } from "@/features/membership/api";
import { currentMembership } from "@/features/membership/view-models";
import { getPerson, getResidence } from "@/features/people/api";
import { formatPhoneDisplay, genderLabel } from "@/features/people/person-display";
import { residencePlace } from "@/features/people/residence";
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
  const [person, history, residence, open] = await Promise.all([
    getPerson(personId),
    can(caller, "membership.read") ? membershipHistory(personId) : null,
    can(caller, "residence.read") ? getResidence(personId) : null,
    can(caller, "follow_up.read") ? followUps({ personId, status: "OPEN" }) : null,
  ]);
  if (!person.ok) return null; // the layout renders the failure

  const current = history?.ok ? currentMembership(history.data.items) : null;
  const base = `/o/${orgSlug}/people/${personId}`;

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-5">
      <Section title="Details">
        <DetailList
          items={[
            { label: "Full name", value: person.data.fullName },
            { label: "Gender", value: genderLabel(person.data.gender) ?? "Not recorded" },
            { label: "Phone", value: person.data.phone ? formatPhoneDisplay(person.data.phone) : "Not recorded" },
            { label: "Email", value: person.data.email ?? "Not recorded" },
            ...(residence?.ok
              ? [{ label: "Lives in", value: residencePlace(residence.data) ?? "Not recorded" }]
              : []),
            { label: "Recorded", value: formatDateTime(person.data.createdAt) },
            { label: "Last updated", value: formatDateTime(person.data.updatedAt) },
          ]}
        />
        <Link href={`${base}/details`} className="mt-4 inline-block text-sm font-medium text-primary hover:underline">
          {can(caller, "person.update") ? "View and edit personal details" : "View personal details"}
        </Link>
      </Section>
      <div className="flex min-w-0 flex-col gap-4 lg:gap-5">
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
        {open ? (
          <Section title="Open follow-ups" contentClassName={open.ok && open.data.items.length > 0 ? "p-0" : undefined}>
            {!open.ok ? (
              <p className="text-sm text-muted-foreground">Follow-ups are not available right now.</p>
            ) : open.data.items.length === 0 ? (
              <p className="text-sm text-muted-foreground">No one needs to reach out at the moment.</p>
            ) : (
              <FollowUpList orgSlug={orgSlug} items={open.data.items.slice(0, 3)} today={new Date().toISOString().slice(0, 10)} by="reason" />
            )}
          </Section>
        ) : null}
      </div>
    </div>
  );
}
