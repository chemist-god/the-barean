import { ChevronLeftIcon, ChevronRightIcon, ClipboardCheckIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ApiFailureState } from "@/components/patterns/api-failure";
import { PageBody } from "@/components/patterns/page-body";
import { PageHeader } from "@/components/patterns/page-header";
import { EmptyState } from "@/components/patterns/states";
import { pageTenant } from "@/components/shells/tenant-gate";
import { Button } from "@/components/ui/button";
import { organizationSummary } from "@/features/dashboard/api";
import { listMemberships } from "@/features/membership/api";
import { ApprovalsQueue } from "@/features/membership-insights/components/approvals-queue";
import { daysSince, formatCount, formatDate } from "@/lib/format";
import { can } from "@/server/shell-context";

export const metadata: Metadata = { title: "Approvals" };

export default async function ApprovalsPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<{ cursor?: string | string[] }>;
}) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  const { caller, orgSlug } = result.tenant;
  const raw = (await searchParams).cursor;
  const cursor = Array.isArray(raw) ? raw[0] : raw;
  const [page, summary] = await Promise.all([listMemberships({ status: "PENDING", cursor }), organizationSummary()]);
  const base = `/o/${orgSlug}/membership/approvals`;
  const pending = summary.ok ? (summary.data.memberships?.pending ?? null) : null;
  return (
    <PageBody className="gap-5">
      <PageHeader
        title={
          <span className="flex items-baseline gap-2">
            Approvals
            {pending !== null ? (
              <span className="text-sm font-medium text-muted-foreground tabular-nums">{formatCount(pending)}</span>
            ) : null}
          </span>
        }
        description="Registrations waiting for a decision. A registration is not a membership until it is approved."
      />
      <section aria-label="Registrations awaiting approval" className="overflow-hidden rounded-[14px] border bg-card">
        {!page.ok ? (
          page.problem?.code === "INVALID_CURSOR" ? (
            <EmptyState
              className="rounded-none border-0"
              title="This page link has expired"
              action={
                <Button asChild variant="outline">
                  <Link href={base}>Back to the first page</Link>
                </Button>
              }
            />
          ) : (
            <div className="p-4">
              <ApiFailureState failure={page} />
            </div>
          )
        ) : page.data.items.length === 0 ? (
          <EmptyState icon={ClipboardCheckIcon} className="rounded-none border-0" title="Nothing is waiting">
            New registrations appear here for a decision.
          </EmptyState>
        ) : (
          <ApprovalsQueue
            orgSlug={orgSlug}
            can={{
              approve: can(caller, "membership.approve"),
              end: can(caller, "membership.manage"),
              readPeople: can(caller, "person.read"),
            }}
            rows={page.data.items.map((m) => ({
              id: m.id,
              personId: m.personId,
              name: page.data.namesIncluded ? m.fullName : null,
              registered: formatDate(m.startedAt),
              waitingDays: daysSince(m.startedAt),
            }))}
          />
        )}
        {page.ok && (cursor || page.data.nextCursor) ? (
          <nav aria-label="Pages" className="flex justify-end gap-2 border-t px-4 py-3">
            {cursor ? (
              <Button asChild variant="outline" size="sm">
                <Link href={base}>
                  <ChevronLeftIcon aria-hidden /> First page
                </Link>
              </Button>
            ) : null}
            {page.data.nextCursor ? (
              <Button asChild variant="outline" size="sm">
                <Link href={`${base}?cursor=${encodeURIComponent(page.data.nextCursor)}`}>
                  Next page <ChevronRightIcon aria-hidden />
                </Link>
              </Button>
            ) : null}
          </nav>
        ) : null}
      </section>
    </PageBody>
  );
}
