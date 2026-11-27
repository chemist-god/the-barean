"use client";

import { BadgeCheckIcon, CircleSlashIcon, IdCardIcon } from "lucide-react";
import { useRef } from "react";

import { ConfirmDialog } from "@/components/patterns/confirm-dialog";
import { DetailList } from "@/components/patterns/misc";
import { StatusBadge } from "@/components/patterns/status-badge";
import { newIdempotencyKey, useActionHandler } from "@/components/patterns/use-server-action";
import { Button } from "@/components/ui/button";

import {
  approveMembershipAction,
  endMembershipAction,
  registerMembershipAction,
} from "../actions";
import type { Membership } from "../schemas";
import type { MembershipAction } from "../view-models";

/**
 * Current state, separate from history; named actions only, each confirmed,
 * none optimistic. A 409 refreshes the page and explains (DS-007).
 */
export function MembershipPanel({
  orgSlug,
  personId,
  personName,
  current,
  actions,
  dates,
}: {
  orgSlug: string;
  personId: string;
  personName: string;
  current: Membership | null;
  actions: MembershipAction[];
  dates: { started: string; approved: string; ended: string };
}) {
  const handle = useActionHandler();
  const keys = useRef({
    register: newIdempotencyKey(),
    approve: newIdempotencyKey(),
    end: newIdempotencyKey(),
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        {current ? (
          <StatusBadge kind="membership" status={current.status} />
        ) : (
          <span className="text-sm text-muted-foreground">No membership or registration recorded.</span>
        )}
        {current?.memberCode ? (
          <span className="text-sm">
            Member code <code className="font-mono font-medium">{current.memberCode}</code>
          </span>
        ) : null}
      </div>
      {current ? (
        <DetailList
          items={[
            { label: "Registered", value: dates.started },
            { label: "Approved", value: dates.approved },
            { label: "Ended", value: dates.ended },
          ]}
        />
      ) : null}
      {actions.length > 0 ? (
        <div className="flex flex-wrap gap-2 border-t pt-4">
          {actions.includes("register") ? (
            <ConfirmDialog
              trigger={
                <Button>
                  <IdCardIcon aria-hidden /> Register membership
                </Button>
              }
              title="Register a membership?"
              description={
                <p>
                  This records a registration for <strong>{personName}</strong>. It stays
                  “awaiting approval” until someone approves it.
                </p>
              }
              confirmLabel="Register"
              onConfirm={() =>
                handle(
                  () => registerMembershipAction(orgSlug, personId, keys.current.register),
                  "Registration recorded. It is awaiting approval.",
                ).then((result) => {
                  keys.current.register = newIdempotencyKey();
                  return result;
                })
              }
            />
          ) : null}
          {actions.includes("approve") && current ? (
            <ConfirmDialog
              trigger={
                <Button>
                  <BadgeCheckIcon aria-hidden /> Approve
                </Button>
              }
              title="Approve this membership?"
              description={
                <p>
                  <strong>{personName}</strong> becomes a member and receives a member code.
                </p>
              }
              confirmLabel="Approve"
              onConfirm={() =>
                handle(
                  () => approveMembershipAction(orgSlug, current.id, keys.current.approve),
                  "Membership approved.",
                )
              }
            />
          ) : null}
          {actions.includes("end") && current ? (
            <ConfirmDialog
              trigger={
                <Button variant="destructive-outline">
                  <CircleSlashIcon aria-hidden /> {current.status === "PENDING" ? "End registration" : "End membership"}
                </Button>
              }
              title={current.status === "PENDING" ? "End this registration?" : "End this membership?"}
              description={
                <p>
                  {current.status === "PENDING"
                    ? `The registration for ${personName} will be closed without approval.`
                    : `${personName} will no longer be a member. The history is kept.`}
                </p>
              }
              consequences="This cannot be undone. A new registration would be needed later."
              confirmLabel={current.status === "PENDING" ? "End registration" : "End membership"}
              destructive
              onConfirm={() =>
                handle(() => endMembershipAction(orgSlug, current.id, keys.current.end), "Ended.")
              }
            />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
