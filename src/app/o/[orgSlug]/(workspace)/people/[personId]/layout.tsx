import { PenLineIcon, PhoneIcon } from "lucide-react";
import Link from "next/link";

import { ApiFailureState } from "@/components/patterns/api-failure";
import { PageBody } from "@/components/patterns/page-body";
import { PageHeader } from "@/components/patterns/page-header";
import { RouteTabs } from "@/components/patterns/route-tabs";
import { pageTenant } from "@/components/shells/tenant-gate";
import { Button } from "@/components/ui/button";
import { assignees } from "@/features/follow-ups/api";
import { FollowUpDialog } from "@/features/follow-ups/components/follow-up-dialogs";
import { getPerson } from "@/features/people/api";
import { formatPhoneDisplay } from "@/features/people/person-display";
import { formatDate } from "@/lib/format";
import { can } from "@/server/shell-context";

export default async function PersonLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ orgSlug: string; personId: string }>;
}) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  const { caller, orgSlug } = result.tenant;
  const { personId } = await params;
  const canAssign = can(caller, "follow_up.assign") && can(caller, "follow_up.read");
  const [person, team] = await Promise.all([getPerson(personId), canAssign ? assignees() : null]);
  if (!person.ok) {
    return (
      <PageBody>
        <ApiFailureState failure={person} notFoundTitle="We couldn't find this person" />
      </PageBody>
    );
  }
  const base = `/o/${orgSlug}/people/${personId}`;
  return (
    <PageBody>
      <PageHeader
        eyebrow="Person"
        title={person.data.fullName}
        description={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1">
              <PhoneIcon className="size-3.5" aria-hidden />
              {person.data.phone ? (
                <a href={`tel:${person.data.phone.replace(/[^+\d]/g, "")}`} className="underline-offset-2 hover:underline">
                  {formatPhoneDisplay(person.data.phone)}
                </a>
              ) : (
                "No phone recorded"
              )}
            </span>
            <span>Recorded {formatDate(person.data.createdAt)}</span>
          </span>
        }
        actions={
          <>
            {canAssign ? (
              <FollowUpDialog
                scope={{ orgSlug, organizationId: caller.organization.id, sessionId: caller.sessionId }}
                assignees={team?.ok ? team.data.items : []}
                person={{ id: personId, fullName: person.data.fullName }}
                variant="outline"
              />
            ) : null}
            {can(caller, "message.send") ? (
              <Button asChild>
                <Link href={`/o/${orgSlug}/messaging/new?personId=${personId}`}>
                  <PenLineIcon aria-hidden /> Message
                </Link>
              </Button>
            ) : null}
          </>
        }
      />
      <RouteTabs
        label="Person sections"
        tabs={[
          { href: base, label: "Overview", exact: true },
          { href: `${base}/details`, label: "Personal details" },
          { href: `${base}/membership`, label: "Membership" },
          { href: `${base}/participation`, label: "Participation" },
          { href: `${base}/responsibilities`, label: "Responsibilities" },
          ...(can(caller, "achievement.read") ? [{ href: `${base}/achievements`, label: "Achievements" }] : []),
          ...(can(caller, "message.read") || can(caller, "message.send") || can(caller, "contact_preference.update")
            ? [{ href: `${base}/messages`, label: "Messages" }]
            : []),
          ...(can(caller, "attendance.record") ? [{ href: `${base}/attendance`, label: "Attendance" }] : []),
          ...(can(caller, "follow_up.read") ? [{ href: `${base}/follow-ups`, label: "Follow-ups" }] : []),
        ]}
      />
      {children}
    </PageBody>
  );
}
