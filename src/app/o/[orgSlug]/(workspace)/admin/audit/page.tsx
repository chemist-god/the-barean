import type { Metadata } from "next";

import { PageBody } from "@/components/patterns/page-body";
import { PageHeader } from "@/components/patterns/page-header";
import { NotAvailable } from "@/components/patterns/states";
import { pageTenant } from "@/components/shells/tenant-gate";

export const metadata: Metadata = { title: "Audit log" };

/** Lock v0.2 §7 retention periods. Wired to the API in Stage B. */
const PERIODS = [7, 14, 30, 60, 90, 120] as const;

/**
 * Stage B seam: the organization audit log needs the audit read API. The
 * period filter and table frame are laid out; nothing is fetched or invented.
 */
export default async function AuditPage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;

  return (
    <PageBody>
      <PageHeader
        title="Audit log"
        description="Writes, sign-ins, sign-outs and access denials in this organization. Kept for 120 days. Reads of personal data are not recorded."
      />
      <fieldset disabled className="flex flex-wrap items-center gap-2">
        <legend className="mb-2 text-sm font-medium text-muted-foreground">Period</legend>
        {PERIODS.map((days) => (
          <span
            key={days}
            className="inline-flex h-9 items-center rounded-lg border bg-card px-3 text-sm text-muted-foreground"
            aria-disabled
          >
            {days} days
          </span>
        ))}
      </fieldset>
      <NotAvailable title="Arriving with the audit API">
        The audit trail is recorded by the API today; this view will read it once the audit endpoint
        is published.
      </NotAvailable>
    </PageBody>
  );
}
