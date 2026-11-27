import { PlusIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ApiFailureState } from "@/components/patterns/api-failure";
import { PageBody } from "@/components/patterns/page-body";
import { PageHeader } from "@/components/patterns/page-header";
import { pageTenant } from "@/components/shells/tenant-gate";
import { Button } from "@/components/ui/button";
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

  return (
    <PageBody>
      <PageHeader
        title="People"
        description="Everyone recorded in your organization. Search by name."
        actions={
          can(caller, "person.create") ? (
            <Button asChild>
              <Link href={`/o/${orgSlug}/people/new`}>
                <PlusIcon aria-hidden /> Add person
              </Link>
            </Button>
          ) : null
        }
      />
      {!page.ok ? (
        <ApiFailureState failure={page} />
      ) : (
        <PeopleDirectory
          scope={{ orgSlug, organizationId: caller.organization.id, sessionId: caller.sessionId }}
          initial={{
            items: page.data.items.map((p) => ({ id: p.id, fullName: p.fullName, phone: p.phone, createdAt: p.createdAt })),
            nextCursor: page.data.nextCursor,
          }}
        />
      )}
    </PageBody>
  );
}
