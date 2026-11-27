import type { Metadata } from "next";

import { PageBody } from "@/components/patterns/page-body";
import { PageHeader } from "@/components/patterns/page-header";
import { ForbiddenState } from "@/components/patterns/states";
import { pageTenant } from "@/components/shells/tenant-gate";
import { InviteForm } from "@/features/access/components/invite-form";
import { can } from "@/server/shell-context";

export const metadata: Metadata = { title: "New invitation" };

export default async function NewInvitationPage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  const { caller, orgSlug } = result.tenant;

  return (
    <PageBody width="form">
      <PageHeader
        title="New invitation"
        description="Create a one-time link that lets someone set a password and sign in to this organization."
      />
      {!can(caller, "access.grant") ? (
        <ForbiddenState />
      ) : (
        <div className="rounded-xl border bg-card p-5 sm:p-6">
          <InviteForm
            scope={{ orgSlug, organizationId: caller.organization.id, sessionId: caller.sessionId }}
            canLinkPerson={can(caller, "person.read")}
          />
        </div>
      )}
    </PageBody>
  );
}
