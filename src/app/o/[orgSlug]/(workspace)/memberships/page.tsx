import { IdCardIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PageBody } from "@/components/patterns/page-body";
import { PageHeader } from "@/components/patterns/page-header";
import { NotAvailable } from "@/components/patterns/states";
import { pageTenant } from "@/components/shells/tenant-gate";
import { Button } from "@/components/ui/button";
import { can } from "@/server/shell-context";

export const metadata: Metadata = { title: "Memberships" };

/**
 * Stage B seam: the approval queue needs a list endpoint for registrations
 * awaiting approval. Until the contract exists this page invents nothing.
 */
export default async function MembershipsPage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  const { caller, orgSlug } = result.tenant;

  return (
    <PageBody>
      <PageHeader
        title="Memberships"
        description="Registrations awaiting approval and membership changes across the organization."
      />
      <NotAvailable title="The approval queue is not available yet">
        <span className="flex flex-col items-center gap-3">
          <span>
            It arrives with the membership queue API. Meanwhile, register, approve and end
            memberships from a person&apos;s Membership tab.
          </span>
          {can(caller, "person.read") ? (
            <Button asChild variant="outline">
              <Link href={`/o/${orgSlug}/people`}>
                <IdCardIcon aria-hidden /> Find a person
              </Link>
            </Button>
          ) : null}
        </span>
      </NotAvailable>
    </PageBody>
  );
}
