import { PlusIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ApiFailureState } from "@/components/patterns/api-failure";
import { PageBody } from "@/components/patterns/page-body";
import { PageHeader } from "@/components/patterns/page-header";
import { pageTenant } from "@/components/shells/tenant-gate";
import { Button } from "@/components/ui/button";
import { organizationSummary } from "@/features/dashboard/api";
import { listPeople } from "@/features/people/api";
import { PeopleDirectory } from "@/features/people/components/people-directory";
import { can } from "@/server/shell-context";

export const metadata: Metadata = { title: "People" };

export default async function PeoplePage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  const { caller, orgSlug } = result.tenant;
  // First page server-rendered; search and further pages go through the BFF.
  const page = await listPeople({});
  const summary = page.ok ? await organizationSummary() : null;
  const total = summary?.ok ? (summary.data.people?.total ?? null) : null;
  const addPersonHref = can(caller, "person.create") ? `/o/${orgSlug}/people/new` : undefined;

  return (
    <PageBody>
      {!page.ok ? (
        <>
          <PageHeader
            title="People"
            description="Manage everyone recorded in your organization."
            inlineActions
            actions={
              addPersonHref ? (
                <Button asChild className="h-11 lg:h-9">
                  <Link href={addPersonHref}>
                    <PlusIcon aria-hidden /> Add person
                  </Link>
                </Button>
              ) : null
            }
          />
          <ApiFailureState failure={page} />
        </>
      ) : (
        <PeopleDirectory
          scope={{ orgSlug, organizationId: caller.organization.id, sessionId: caller.sessionId }}
          total={total}
          addPersonHref={addPersonHref}
          canOpenMembership={can(caller, "membership.read")}
          initial={{
            items: page.data.items.map((person) => ({
              id: person.id,
              fullName: person.fullName,
              phone: person.phone,
              createdAt: person.createdAt,
            })),
            nextCursor: page.data.nextCursor,
          }}
        />
      )}
    </PageBody>
  );
}
