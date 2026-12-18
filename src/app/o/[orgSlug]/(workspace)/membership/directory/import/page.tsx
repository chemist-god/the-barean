import { ChevronLeftIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PageBody } from "@/components/patterns/page-body";
import { PageHeader } from "@/components/patterns/page-header";
import { ForbiddenState } from "@/components/patterns/states";
import { pageTenant } from "@/components/shells/tenant-gate";
import { ImportWizard } from "@/features/membership-insights/components/import-wizard";
import { can } from "@/server/shell-context";

export const metadata: Metadata = { title: "Import people" };

export default async function ImportPeoplePage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  const { caller, orgSlug } = result.tenant;
  const directory = `/o/${orgSlug}/membership/directory`;
  const allowed = can(caller, "person.import") && can(caller, "person.create");
  return (
    <PageBody className="gap-5">
      <Link href={directory} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeftIcon className="size-4" aria-hidden /> Directory
      </Link>
      <PageHeader
        title="Import people"
        description="Add many people at once from a spreadsheet saved as CSV. You check every row before anyone is created."
      />
      {allowed ? (
        <ImportWizard
          orgSlug={orgSlug}
          directoryHref={directory}
          can={{
            register: can(caller, "membership.register"),
            personDetails: can(caller, "person_detail.update"),
            readPeople: can(caller, "person.read"),
          }}
        />
      ) : (
        <ForbiddenState />
      )}
    </PageBody>
  );
}
