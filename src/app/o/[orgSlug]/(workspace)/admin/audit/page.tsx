import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";

import { ApiFailureState } from "@/components/patterns/api-failure";
import { PageBody } from "@/components/patterns/page-body";
import { PageHeader } from "@/components/patterns/page-header";
import { pageTenant } from "@/components/shells/tenant-gate";
import { Button } from "@/components/ui/button";
import { auditActions, auditPage } from "@/features/audit/api";
import { AuditTable } from "@/features/audit/components/audit-table";
import {
  AUDIT_PERIODS,
  auditPageHref,
  groupActions,
  parseAuditFilters,
} from "@/features/audit/schemas";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Audit log" };

const selectClass =
  "h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground";

/** Organization audit log (GET /audit, /audit/actions). Filters live in the URL: no personal data. */
export default async function AuditPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  const { caller, orgSlug } = result.tenant;
  const filters = parseAuditFilters(await searchParams);
  const [page, actions] = await Promise.all([auditPage(filters), auditActions()]);
  const descriptions = actions.ok
    ? Object.fromEntries(actions.data.items.map((item) => [item.action, item.description]))
    : {};
  const groups = actions.ok ? groupActions(actions.data.items) : [];
  const action = `/o/${orgSlug}/admin/audit`;

  return (
    <PageBody>
      <PageHeader
        title="Audit log"
        description="Writes, sign-ins, sign-outs and access denials in this organization, newest first. Reads of personal data are not recorded."
      />
      <nav aria-label="Period" className="flex flex-col gap-2">
        <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap">
          {AUDIT_PERIODS.map((days) => (
            <Button
              key={days}
              asChild
              size="sm"
              variant={filters.period === days ? "default" : "outline"}
            >
              <Link href={auditPageHref(orgSlug, { ...filters, period: days })} aria-current={filters.period === days ? "page" : undefined}>
                {days} days
              </Link>
            </Button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          Records older than 120 days are purged.
          {page.ok ? ` Showing since ${formatDateTime(page.data.since)}.` : ""}
        </p>
      </nav>

      <form method="get" action={action} className="grid grid-cols-1 gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_2fr_auto] lg:items-end">
        <input type="hidden" name="period" value={filters.period} />
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Action
          <select name="action" defaultValue={filters.action ?? ""} className={selectClass}>
            <option value="">All actions</option>
            {groups.map((group) => (
              <optgroup key={group.domain} label={group.domain}>
                <option value={`${group.domain}.`}>Everything in {group.domain}</option>
                {group.items.map((item) => (
                  <option key={item.action} value={item.action}>
                    {item.description}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Outcome
          <select name="outcome" defaultValue={filters.outcome ?? ""} className={selectClass}>
            <option value="">Any outcome</option>
            <option value="SUCCEEDED">Succeeded</option>
            <option value="DENIED">Denied</option>
            <option value="FAILED">Failed</option>
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Actor account id
          <input
            name="actor"
            defaultValue={filters.actorUserId ?? ""}
            placeholder="Account uuid"
            pattern="[0-9a-fA-F-]{36}"
            className={cn(selectClass, "font-mono")}
            autoComplete="off"
          />
        </label>
        <div className="flex gap-2">
          <Button type="submit">Apply</Button>
          <Button asChild variant="ghost">
            <Link href={auditPageHref(orgSlug, { period: filters.period })}>Clear</Link>
          </Button>
        </div>
        {filters.resourceType || filters.resourceId ? (
          <p className="text-sm text-muted-foreground sm:col-span-2 lg:col-span-4">
            Also filtered by resource {filters.resourceType ?? ""} {filters.resourceId ?? ""}.
            {filters.resourceType ? <input type="hidden" name="resourceType" value={filters.resourceType} /> : null}
            {filters.resourceId ? <input type="hidden" name="resourceId" value={filters.resourceId} /> : null}
          </p>
        ) : null}
      </form>

      {!page.ok ? (
        <ApiFailureState failure={page} />
      ) : (
        <AuditTable
          key={auditPageHref(orgSlug, filters)}
          scope={{ orgSlug, organizationId: caller.organization.id, sessionId: caller.sessionId }}
          filters={filters}
          initial={page.data}
          descriptions={descriptions}
          grants={caller.grants.filter((g) => g.unitId === null).map((g) => g.action)}
          renderedAt={Date.parse(page.data.since) + filters.period * 86_400_000}
        />
      )}
    </PageBody>
  );
}
