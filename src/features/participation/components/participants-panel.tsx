"use client";

import { BadgeCheckIcon, CircleSlashIcon, UserPlusIcon } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";

import { ConfirmDialog } from "@/components/patterns/confirm-dialog";
import { FormError } from "@/components/patterns/form-error";
import { StatusBadge } from "@/components/patterns/status-badge";
import { newIdempotencyKey, useActionHandler } from "@/components/patterns/use-server-action";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { PersonPicker } from "@/features/people/components/person-picker";
import type { PersonHit } from "@/features/people/use-people-search";
import type { ActionFailure } from "@/lib/action-result";

import {
  approveParticipationAction,
  endParticipationAction,
  requestParticipationAction,
} from "../actions";

export type ParticipantRow = {
  id: string;
  personId: string;
  personName: string | null;
  status: "PENDING" | "ACTIVE" | "INACTIVE";
  since: string;
  activeAssignments: number | null;
};

type Scope = { orgSlug: string; organizationId: string; sessionId: string };

export function ParticipantsPanel({
  scope,
  unitId,
  unitName,
  rows,
  can,
  archived,
}: {
  scope: Scope;
  unitId: string;
  unitName: string;
  rows: ParticipantRow[];
  can: { request: boolean; approve: boolean; end: boolean; searchPeople: boolean; readPeople: boolean };
  archived: boolean;
}) {
  const handle = useActionHandler();
  const keys = useRef(new Map<string, string>());
  const keyFor = (intent: string) => {
    const existing = keys.current.get(intent);
    if (existing) return existing;
    const key = newIdempotencyKey();
    keys.current.set(intent, key);
    return key;
  };
  const open = rows.filter((row) => row.status !== "INACTIVE");
  const ended = rows.filter((row) => row.status === "INACTIVE");

  const renderRow = (row: ParticipantRow) => (
    <li key={row.id} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        {row.personName ? (
          can.readPeople ? (
            <Link href={`/o/${scope.orgSlug}/people/${row.personId}`} className="font-medium hover:text-primary hover:underline">
              {row.personName}
            </Link>
          ) : (
            <span className="font-medium">{row.personName}</span>
          )
        ) : (
          <span className="font-medium text-muted-foreground">Person not visible to you</span>
        )}
        <p className="text-sm text-muted-foreground">{row.since}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge kind="participation" status={row.status} />
        {!archived && row.status === "PENDING" && can.approve ? (
          <ConfirmDialog
            trigger={
              <Button size="sm">
                <BadgeCheckIcon aria-hidden /> Approve
              </Button>
            }
            title="Approve this participant?"
            description={<p>{row.personName ?? "This person"} becomes an active participant of {unitName}.</p>}
            confirmLabel="Approve"
            onConfirm={() =>
              handle(() => approveParticipationAction(scope.orgSlug, row.id, keyFor(`approve:${row.id}`)), "Participation approved.")
            }
          />
        ) : null}
        {row.status !== "INACTIVE" && can.end ? (
          <ConfirmDialog
            trigger={
              <Button size="sm" variant="destructive-outline">
                <CircleSlashIcon aria-hidden /> End
              </Button>
            }
            title="End this participation?"
            description={<p>{row.personName ?? "This person"} will no longer participate in {unitName}.</p>}
            consequences={
              row.activeAssignments === null
                ? "Any positions or functions this person holds in this unit end too (V04-ADR-013)."
                : row.activeAssignments > 0
                  ? `This also ends ${row.activeAssignments} active ${row.activeAssignments === 1 ? "assignment" : "assignments"} in this unit, and the access they gave (V04-ADR-013).`
                  : "They hold no active positions or functions here."
            }
            confirmLabel="End participation"
            destructive
            onConfirm={() =>
              handle(
                () => endParticipationAction(scope.orgSlug, row.id, keyFor(`end:${row.id}`)),
                (data) =>
                  data.endedAssignmentIds.length > 0
                    ? `Participation ended, with ${data.endedAssignmentIds.length} assignment(s).`
                    : "Participation ended.",
              )
            }
          />
        ) : null}
      </div>
    </li>
  );

  return (
    <div className="flex flex-col gap-5">
      {!archived && can.request ? (
        <div>
          <AddParticipantDialog
            scope={scope}
            unitId={unitId}
            unitName={unitName}
            canSearch={can.searchPeople}
            exclude={new Set(open.map((row) => row.personId))}
          />
        </div>
      ) : null}
      {open.length === 0 ? (
        <p className="text-sm text-muted-foreground">No current or pending participants.</p>
      ) : (
        <ul className="flex flex-col divide-y">{open.map(renderRow)}</ul>
      )}
      {ended.length > 0 ? (
        <details className="rounded-lg border px-3 py-2">
          <summary className="cursor-pointer text-sm font-medium">Ended ({ended.length})</summary>
          <ul className="mt-2 flex flex-col divide-y">{ended.map(renderRow)}</ul>
        </details>
      ) : null}
    </div>
  );
}

function AddParticipantDialog({
  scope,
  unitId,
  unitName,
  canSearch,
  exclude,
}: {
  scope: Scope;
  unitId: string;
  unitName: string;
  canSearch: boolean;
  exclude: ReadonlySet<string>;
}) {
  const [open, setOpen] = useState(false);
  const [person, setPerson] = useState<PersonHit | null>(null);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<ActionFailure | null>(null);
  const key = useRef(newIdempotencyKey());
  const handle = useActionHandler();

  return (
    <Dialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
      <DialogTrigger asChild>
        <Button>
          <UserPlusIcon aria-hidden /> Add participant
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add a participant to {unitName}</DialogTitle>
          <DialogDescription>
            This creates a participation request. It becomes active once approved.
          </DialogDescription>
        </DialogHeader>
        {failure ? <FormError message={failure.message} correlationId={failure.correlationId} /> : null}
        {canSearch ? (
          <PersonPicker scope={scope} label="Person" selected={person} onSelect={setPerson} exclude={exclude} />
        ) : (
          <p className="text-sm text-muted-foreground">
            Adding a participant needs people search, which your access does not include.
          </p>
        )}
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
            Cancel
          </Button>
          <Button
            disabled={!person || pending}
            onClick={async () => {
              if (!person) return;
              setPending(true);
              setFailure(null);
              const result = await handle(
                () => requestParticipationAction(scope.orgSlug, unitId, person.id, key.current),
                `${person.fullName} added; awaiting approval.`,
              );
              setPending(false);
              if (result.ok) {
                key.current = newIdempotencyKey();
                setPerson(null);
                setOpen(false);
              } else setFailure(result);
            }}
          >
            {pending ? <Spinner /> : null}
            Add participant
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
