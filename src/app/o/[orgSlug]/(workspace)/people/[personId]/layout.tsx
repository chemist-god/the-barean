import { PhoneIcon } from "lucide-react";

import { ApiFailureState } from "@/components/patterns/api-failure";
import { PageBody } from "@/components/patterns/page-body";
import { PageHeader } from "@/components/patterns/page-header";
import { RouteTabs } from "@/components/patterns/route-tabs";
import { pageTenant } from "@/components/shells/tenant-gate";
import { getPerson } from "@/features/people/api";
import { formatDate } from "@/lib/format";

export default async function PersonLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ orgSlug: string; personId: string }>;
}) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  const { orgSlug } = result.tenant;
  const { personId } = await params;
  const person = await getPerson(personId);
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
              {person.data.phone ?? "No phone recorded"}
            </span>
            <span>Recorded {formatDate(person.data.createdAt)}</span>
          </span>
        }
      />
      <RouteTabs
        label="Person sections"
        tabs={[
          { href: base, label: "Overview", exact: true },
          { href: `${base}/membership`, label: "Membership" },
          { href: `${base}/participation`, label: "Participation" },
          { href: `${base}/responsibilities`, label: "Responsibilities" },
        ]}
      />
      {children}
    </PageBody>
  );
}
