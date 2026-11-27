import { KeyRoundIcon, MailPlusIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ApiFailureState } from "@/components/patterns/api-failure";
import { PageBody } from "@/components/patterns/page-body";
import { PageHeader } from "@/components/patterns/page-header";
import { EmptyState } from "@/components/patterns/states";
import { pageTenant } from "@/components/shells/tenant-gate";
import { Button } from "@/components/ui/button";
import { listAccess } from "@/features/access/api";
import { AccessList } from "@/features/access/components/access-list";
import { formatDate } from "@/lib/format";
import { personNames } from "@/server/people-names";
import { can } from "@/server/shell-context";

export const metadata: Metadata = { title: "Access & invitations" };

export default async function AccessPage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  const { caller, orgSlug } = result.tenant;
  const canInvite = can(caller, "access.grant");
  const access = await listAccess();

  const header = (
    <PageHeader
      title="Access & invitations"
      description="Accounts that can sign in to this organization, and what they may do."
      actions={
        canInvite ? (
          <Button asChild>
            <Link href={`/o/${orgSlug}/admin/invitations/new`}>
              <MailPlusIcon aria-hidden /> New invitation
            </Link>
          </Button>
        ) : null
      }
    />
  );

  if (!access.ok) {
    return (
      <PageBody>
        {header}
        <ApiFailureState failure={access} />
      </PageBody>
    );
  }

  const names = can(caller, "person.read")
    ? await personNames(access.data.items.flatMap((a) => (a.personId ? [a.personId] : [])))
    : new Map<string, string>();
  const rows = access.data.items.map((item) => {
    const live = item.grants.filter((g) => g.revokedAt === null);
    return {
      id: item.id,
      email: item.email,
      status: item.status,
      person: item.personId ? (names.get(item.personId) ?? "Linked (not visible to you)") : "Not linked",
      direct: live.filter((g) => g.source === "DIRECT").length,
      derived: live.filter((g) => g.source === "RESPONSIBILITY").length,
      created: formatDate(item.createdAt),
    };
  });

  return (
    <PageBody>
      {header}
      {rows.length === 0 ? (
        <EmptyState icon={KeyRoundIcon} title="No accounts yet">
          {canInvite ? "Invite the first person to sign in." : "Accounts appear here once invited."}
        </EmptyState>
      ) : (
        <AccessList orgSlug={orgSlug} rows={rows} />
      )}
    </PageBody>
  );
}
