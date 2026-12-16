"use client";

import { BadgeCheckIcon, CircleSlashIcon } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/patterns/confirm-dialog";
import { newIdempotencyKey, useActionHandler } from "@/components/patterns/use-server-action";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { failureMessage } from "@/lib/action-result";
import { formatCount } from "@/lib/format";
import { cn } from "@/lib/utils";
import { approveMembershipAction, endMembershipAction } from "@/features/membership/actions";

import { bulkApproveAction } from "../actions";

export type ApprovalRow = {
  id: string;
  personId: string;
  name: string | null;
  registered: string;
  waitingDays: number;
};

/**
 * Registrations awaiting a decision. Approve one, or select several and
 * approve them together; each is approved on its own, so one refusal does
 * not stop the rest, and the result says which were refused and why.
 */
export function ApprovalsQueue({
  orgSlug,
  rows,
  can,
}: {
  orgSlug: string;
  rows: ApprovalRow[];
  can: { approve: boolean; end: boolean; readPeople: boolean };
}) {
  const handle = useActionHandler();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const keys = useRef(new Map<string, string>());
  const keyFor = (intent: string) => {
    if (!keys.current.has(intent)) keys.current.set(intent, newIdempotencyKey());
    return keys.current.get(intent)!;
  };
  const visible = new Set(rows.map((r) => r.id));
  const chosen = [...selected].filter((id) => visible.has(id));
  const all = rows.length > 0 && chosen.length === rows.length;
  const toggle = (id: string) =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div>
      {can.approve ? (
        <div className="flex min-h-12 flex-wrap items-center justify-between gap-2 border-b bg-muted/30 px-4 py-2">
          <label className="flex items-center gap-3 text-sm font-medium">
            <Checkbox
              checked={all ? true : chosen.length > 0 ? "indeterminate" : false}
              onCheckedChange={() => setSelected(all ? new Set() : new Set(rows.map((r) => r.id)))}
              aria-label="Select every registration on this page"
            />
            {chosen.length > 0 ? `${formatCount(chosen.length)} selected` : "Select all on this page"}
          </label>
          {chosen.length > 0 ? (
            <ConfirmDialog
              trigger={
                <Button size="sm">
                  <BadgeCheckIcon aria-hidden /> Approve {formatCount(chosen.length)}
                </Button>
              }
              title={`Approve ${formatCount(chosen.length)} ${chosen.length === 1 ? "registration" : "registrations"}?`}
              description={
                <p>
                  Each person becomes a member and receives a member number. Any that were decided meanwhile are
                  skipped and reported.
                </p>
              }
              confirmLabel="Approve"
              onConfirm={() =>
                handle(
                  () => bulkApproveAction(orgSlug, chosen, keyFor(`bulk:${chosen.join(",")}`)),
                  (data) => {
                    setSelected(new Set());
                    if (data.refused === 0) return `${formatCount(data.done)} approved.`;
                    const reasons = [...new Set(data.items.filter((i) => i.outcome !== "DONE").map((i) => failureMessage("conflict", i.outcome)))];
                    toast.warning(`${formatCount(data.refused)} not approved`, { description: reasons.join(" ") });
                    return `${formatCount(data.done)} approved.`;
                  },
                )
              }
            />
          ) : null}
        </div>
      ) : null}
      <ul className="divide-y">
        {rows.map((row) => {
          const label = row.name ?? "Person record";
          const isChosen = selected.has(row.id);
          return (
            <li
              key={row.id}
              className={cn(
                "grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-2 px-4 py-3 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center",
                isChosen && "bg-primary/[0.05]",
              )}
            >
              {can.approve ? (
                <Checkbox
                  checked={isChosen}
                  onCheckedChange={() => toggle(row.id)}
                  aria-label={`Select ${label}`}
                  className="mt-1 sm:mt-0"
                />
              ) : (
                <span />
              )}
              <div className="min-w-0">
                {can.readPeople ? (
                  <Link href={`/o/${orgSlug}/people/${row.personId}/membership`} className="font-medium hover:text-primary hover:underline">
                    {label}
                  </Link>
                ) : (
                  <span className="font-medium">{label}</span>
                )}
                <p className="text-[13px] text-muted-foreground">
                  Registered {row.registered}
                  {row.waitingDays >= 14 ? (
                    <span className="text-warning"> · waiting {formatCount(row.waitingDays)} days</span>
                  ) : null}
                </p>
              </div>
              <div className="col-start-2 flex flex-wrap gap-2 sm:col-start-3 sm:justify-end">
                {can.approve ? (
                  <ConfirmDialog
                    trigger={
                      <Button size="sm" variant="outline">
                        <BadgeCheckIcon aria-hidden /> Approve
                      </Button>
                    }
                    title="Approve this registration?"
                    description={<p>{label} becomes a member and receives a member number.</p>}
                    confirmLabel="Approve"
                    onConfirm={() =>
                      handle(() => approveMembershipAction(orgSlug, row.id, keyFor(`a:${row.id}`)), "Membership approved.")
                    }
                  />
                ) : null}
                {can.end ? (
                  <ConfirmDialog
                    trigger={
                      <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive">
                        <CircleSlashIcon aria-hidden /> Decline
                      </Button>
                    }
                    title="Decline this registration?"
                    description={<p>The registration for {label} is closed without approval.</p>}
                    consequences="This cannot be undone. A new registration would be needed later."
                    confirmLabel="Decline registration"
                    destructive
                    onConfirm={() =>
                      handle(() => endMembershipAction(orgSlug, row.id, keyFor(`e:${row.id}`)), "Registration declined.")
                    }
                  />
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
