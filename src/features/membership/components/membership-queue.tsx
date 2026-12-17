"use client";

import { BadgeCheckIcon, CircleSlashIcon } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";

import { ConfirmDialog } from "@/components/patterns/confirm-dialog";
import { StatusBadge } from "@/components/patterns/status-badge";
import { newIdempotencyKey, useActionHandler } from "@/components/patterns/use-server-action";
import { Button } from "@/components/ui/button";

import { approveMembershipAction, endMembershipAction } from "../actions";

export type QueueRow = {
  id: string;
  personId: string;
  name: string | null;
  status: "PENDING" | "ACTIVE" | "INACTIVE";
  memberCode: string | null;
  when: string;
};

/**
 * Membership list for one status. Pending rows carry the named actions
 * Approve and End; each is confirmed, none is optimistic, a 409 refreshes.
 */
export function MembershipQueue({
  orgSlug,
  rows,
  can,
}: {
  orgSlug: string;
  rows: QueueRow[];
  can: { approve: boolean; end: boolean; readPeople: boolean };
}) {
  const handle = useActionHandler();
  const keys = useRef(new Map<string, string>());
  const keyFor = (intent: string) => {
    if (!keys.current.has(intent)) keys.current.set(intent, newIdempotencyKey());
    return keys.current.get(intent)!;
  };

  return (
    <div className="md:grid md:grid-cols-[minmax(0,1.6fr)_6.5rem_minmax(8rem,1fr)_auto] md:gap-x-3">
      <div className="col-span-full hidden items-center border-b bg-muted/40 px-4 py-2.5 text-xs font-medium text-muted-foreground md:grid md:grid-cols-subgrid">
        <span>Person</span>
        <span>Member code</span>
        <span>When</span>
        <span className="text-right">Status</span>
      </div>
      <ul className="col-span-full flex flex-col divide-y md:grid md:grid-cols-subgrid">
      {rows.map((row) => {
        const label = row.name ?? "Person record";
        return (
          <li
            key={row.id}
            className="col-span-full grid grid-cols-1 gap-3 px-4 py-3 md:grid-cols-subgrid md:items-center"
          >
            <div className="min-w-0">
              {can.readPeople ? (
                <Link
                  href={`/o/${orgSlug}/people/${row.personId}/membership`}
                  className="font-medium hover:text-primary hover:underline"
                >
                  {label}
                </Link>
              ) : (
                <span className="font-medium">{label}</span>
              )}
              <p className="text-[13px] text-muted-foreground md:hidden">{row.when}</p>
            </div>
            <p className={row.memberCode ? "text-sm" : "text-sm max-md:sr-only"}>
              <span className="text-muted-foreground md:sr-only">Member code </span>
              {row.memberCode ? (
                <span className="font-mono text-foreground tabular-nums">{row.memberCode}</span>
              ) : (
                <span className="text-muted-foreground">
                  —<span className="sr-only"> not issued yet</span>
                </span>
              )}
            </p>
            <p className="hidden text-sm text-muted-foreground md:block">{row.when}</p>
            <div className="flex flex-wrap items-center gap-2 md:justify-end">
              <StatusBadge kind="membership" status={row.status} />
              {row.status === "PENDING" && can.approve ? (
                <ConfirmDialog
                  trigger={
                    <Button size="sm">
                      <BadgeCheckIcon aria-hidden /> Approve
                    </Button>
                  }
                  title="Approve this registration?"
                  description={<p>{label} becomes a member and receives a member code.</p>}
                  confirmLabel="Approve"
                  onConfirm={() =>
                    handle(() => approveMembershipAction(orgSlug, row.id, keyFor(`a:${row.id}`)), "Membership approved.")
                  }
                />
              ) : null}
              {row.status !== "INACTIVE" && can.end ? (
                <ConfirmDialog
                  trigger={
                    <Button size="sm" variant="destructive-outline">
                      <CircleSlashIcon aria-hidden /> {row.status === "PENDING" ? "Decline" : "End"}
                    </Button>
                  }
                  title={row.status === "PENDING" ? "Decline this registration?" : "End this membership?"}
                  description={
                    <p>
                      {row.status === "PENDING"
                        ? `The registration for ${label} is closed without approval.`
                        : `${label} will no longer be a member. History is kept.`}
                    </p>
                  }
                  consequences="This cannot be undone. A new registration would be needed later."
                  confirmLabel={row.status === "PENDING" ? "Decline registration" : "End membership"}
                  destructive
                  onConfirm={() =>
                    handle(() => endMembershipAction(orgSlug, row.id, keyFor(`e:${row.id}`)), "Ended.")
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
