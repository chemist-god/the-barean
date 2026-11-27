import type { Metadata } from "next";

import { PageBody } from "@/components/patterns/page-body";
import { PageHeader } from "@/components/patterns/page-header";
import { ForbiddenState } from "@/components/patterns/states";
import { pageTenant } from "@/components/shells/tenant-gate";
import { AddPersonFlow } from "@/features/people/components/add-person-flow";
import { can } from "@/server/shell-context";

export const metadata: Metadata = { title: "Add person" };

export default async function NewPersonPage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  const { caller, orgSlug } = result.tenant;

  return (
    <PageBody width="form">
      <PageHeader
        title="Add a person"
        description="Search first so the same person is not recorded twice."
      />
      {/* Presentation hint only; the API decides on submit. */}
      {!can(caller, "person.create") || !can(caller, "person.read") ? (
        <ForbiddenState />
      ) : (
        <div className="rounded-xl border bg-card p-5 sm:p-6">
          <AddPersonFlow
            scope={{
              orgSlug,
              organizationId: caller.organization.id,
              sessionId: caller.sessionId,
            }}
            canRegisterMembership={can(caller, "membership.register")}
          />
        </div>
      )}
    </PageBody>
  );
}
