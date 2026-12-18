import { ArrowLeftRightIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ApiFailureState } from "@/components/patterns/api-failure";
import { Notice } from "@/components/patterns/form-error";
import { PageBody } from "@/components/patterns/page-body";
import { PageHeader } from "@/components/patterns/page-header";
import { EmptyState } from "@/components/patterns/states";
import { ViewLinks } from "@/components/patterns/view-switch";
import { pageTenant } from "@/components/shells/tenant-gate";
import { Button } from "@/components/ui/button";
import { listTransfers, transferTypes } from "@/features/transfers/api";
import { NewTransferDialog, TransferList } from "@/features/transfers/components/transfers-view";
import { unitTree } from "@/features/units/api";
import { displayClassification, flattenTree } from "@/features/units/view-models";
import { formatCount } from "@/lib/format";
import { can } from "@/server/shell-context";

export const metadata: Metadata = { title: "Transfers" };

export default async function TransfersPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<{ status?: string | string[]; cursor?: string | string[] }>;
}) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  const { caller, orgSlug } = result.tenant;
  const query = await searchParams;
  const first = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v);
  const all = first(query.status)?.toLowerCase() === "all";
  const cursor = first(query.cursor);
  const canRequest = can(caller, "transfer.request");
  const canSetUp = can(caller, "transfer_type.define");

  const [page, types, tree] = await Promise.all([
    listTransfers({ status: all ? undefined : "REQUESTED", cursor }),
    canRequest ? transferTypes() : null,
    canRequest && can(caller, "unit.read") ? unitTree() : null,
  ]);
  const base = `/o/${orgSlug}/membership/transfers`;
  const here = all ? `${base}?status=all` : base;
  const activeTypes = types?.ok ? types.data.items.filter((t) => t.status === "ACTIVE") : [];
  const units =
    tree?.ok
      ? flattenTree(tree.data.items)
          .filter(({ unit }) => unit.status === "ACTIVE")
          .map(({ unit, path }) => ({
            id: unit.id,
            name: unit.name,
            classification: unit.classification,
            classificationLabel: displayClassification(unit.classification),
            path: path.join(" › "),
          }))
      : [];

  return (
    <PageBody className="gap-5">
      <PageHeader
        title="Transfers"
        description="Moves between house churches, districts, branches or departments. What each kind of transfer does is set by your church."
        actions={
          canRequest && activeTypes.length > 0 && units.length > 0 ? (
            <NewTransferDialog
              scope={{ orgSlug, organizationId: caller.organization.id, sessionId: caller.sessionId }}
              types={activeTypes}
              units={units}
              canSearch={can(caller, "person.read")}
              canReadParticipation={can(caller, "participation.read")}
            />
          ) : null
        }
      />

      {canRequest && types?.ok && activeTypes.length === 0 ? (
        <Notice tone="info">
          No transfer types are set up yet.{" "}
          {canSetUp ? (
            <Link href={`/o/${orgSlug}/membership/settings/transfers`} className="font-medium underline underline-offset-2">
              Set up transfer types
            </Link>
          ) : (
            "Ask an administrator to set them up."
          )}
        </Notice>
      ) : null}

      <ViewLinks
        label="Transfer status"
        items={[
          { href: base, label: "Open", active: !all, count: page.ok ? formatCount(page.data.open) : null },
          { href: `${base}?status=all`, label: "All", active: all },
        ]}
      />

      <section aria-label={all ? "All transfers" : "Open transfers"} className="overflow-hidden rounded-[14px] border bg-card">
        {!page.ok ? (
          page.problem?.code === "INVALID_CURSOR" ? (
            <EmptyState
              className="rounded-none border-0"
              title="This page link has expired"
              action={
                <Button asChild variant="outline">
                  <Link href={here}>Back to the first page</Link>
                </Button>
              }
            />
          ) : (
            <div className="p-4">
              <ApiFailureState failure={page} />
            </div>
          )
        ) : page.data.items.length === 0 ? (
          <EmptyState icon={ArrowLeftRightIcon} className="rounded-none border-0" title={all ? "No transfers yet" : "No open transfers"}>
            {all ? "Transfers you request or approve appear here." : "Requests that wait for a decision appear here."}
          </EmptyState>
        ) : (
          <TransferList
            orgSlug={orgSlug}
            items={page.data.items}
            can={{
              approve: can(caller, "transfer.approve"),
              request: canRequest,
              readPeople: can(caller, "person.read"),
            }}
          />
        )}
        {page.ok && (cursor || page.data.nextCursor) ? (
          <nav aria-label="Pages" className="flex justify-end gap-2 border-t px-4 py-3">
            {cursor ? (
              <Button asChild variant="outline" size="sm">
                <Link href={here}>
                  <ChevronLeftIcon aria-hidden /> First page
                </Link>
              </Button>
            ) : null}
            {page.data.nextCursor ? (
              <Button asChild variant="outline" size="sm">
                <Link href={`${here}${all ? "&" : "?"}cursor=${encodeURIComponent(page.data.nextCursor)}`}>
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
