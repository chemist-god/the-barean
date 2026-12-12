"use client";

import { MoreHorizontalIcon, UserCheckIcon, UserMinusIcon } from "lucide-react";
import { useRef, useState } from "react";

import { ConfirmDialog } from "@/components/patterns/confirm-dialog";
import { FormError, Notice } from "@/components/patterns/form-error";
import { StatusBadge } from "@/components/patterns/status-badge";
import { newIdempotencyKey, useActionHandler } from "@/components/patterns/use-server-action";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import type { ActionFailure, ActionResult } from "@/lib/action-result";

import { assignResponsibilityAction, revokeAssignmentAction } from "../actions";

export type AssignmentRow = {
  id: string;
  holder: string;
  title: string;
  kind: "POSITION" | "FUNCTION" | null;
  status: "ACTIVE" | "INACTIVE";
  when: string;
};

export type Option = { id: string; label: string; hint?: string };

export function AssignmentsPanel({
  orgSlug,
  rows,
  definitions,
  participants,
  can,
  archived,
}: {
  orgSlug: string;
  rows: AssignmentRow[];
  definitions: Option[];
  participants: Option[];
  can: { assign: boolean; revoke: boolean };
  archived: boolean;
}) {
  const handle = useActionHandler();
  const keys = useRef(new Map<string, string>());
  const keyFor = (id: string) => {
    if (!keys.current.has(id)) keys.current.set(id, newIdempotencyKey());
    return keys.current.get(id)!;
  };
  const active = rows.filter((row) => row.status === "ACTIVE");
  const history = rows.filter((row) => row.status === "INACTIVE");

  const renderRow = (row: AssignmentRow) => (
    <li key={row.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
      <div className="min-w-0">
        <p className="truncate font-medium">{row.holder}</p>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
          <span className="truncate">{row.title}</span>
          {row.kind ? (
            <Badge variant="outline" size="sm" className="hidden sm:inline-flex">
              {row.kind === "POSITION" ? "Position" : "Function"}
            </Badge>
          ) : null}
          <span>{row.when}</span>
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <StatusBadge kind="assignment" status={row.status} />
        {row.status === "ACTIVE" && can.revoke ? (
          <AssignmentMenu
            label={row.title}
            holder={row.holder}
            onRevoke={() => handle(() => revokeAssignmentAction(orgSlug, row.id, keyFor(row.id)), "Assignment revoked.")}
          />
        ) : null}
      </div>
    </li>
  );

  return (
    <div className="flex flex-col gap-5">
      {!archived && can.assign ? (
        <div className="flex justify-end">
          <AssignDialog orgSlug={orgSlug} definitions={definitions} participants={participants} />
        </div>
      ) : null}
      {active.length === 0 ? (
        <p className="text-sm text-muted-foreground">No one holds a position or function here yet.</p>
      ) : (
        <ul className="flex flex-col divide-y">{active.map(renderRow)}</ul>
      )}
      {history.length > 0 ? (
        <details className="rounded-lg border px-3 py-2">
          <summary className="cursor-pointer text-sm font-medium">History ({history.length})</summary>
          <ul className="mt-2 flex flex-col divide-y">{history.map(renderRow)}</ul>
        </details>
      ) : null}
    </div>
  );
}

function AssignmentMenu({
  label,
  holder,
  onRevoke,
}: {
  label: string;
  holder: string;
  onRevoke: () => Promise<ActionResult<unknown>>;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="ghost" size="icon-sm" className="size-8" aria-label={`Actions for ${label}`}>
            <MoreHorizontalIcon aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-40">
          <DropdownMenuItem
            variant="destructive"
            className="min-h-9"
            onSelect={() => {
              setTimeout(() => setOpen(true), 0);
            }}
          >
            <UserMinusIcon aria-hidden /> Revoke
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {open ? (
        <ConfirmDialog
          open
          onOpenChange={(next) => {
            if (!next) setOpen(false);
          }}
          title="Revoke this assignment?"
          description={
            <p>
              {holder} will no longer hold <strong>{label}</strong>.
            </p>
          }
          consequences="Any access this responsibility gave their account ends with it."
          confirmLabel="Revoke"
          destructive
          onConfirm={onRevoke}
        />
      ) : null}
    </>
  );
}

function AssignDialog({
  orgSlug,
  definitions,
  participants,
}: {
  orgSlug: string;
  definitions: Option[];
  participants: Option[];
}) {
  const [open, setOpen] = useState(false);
  const [definitionId, setDefinitionId] = useState("");
  const [participationId, setParticipationId] = useState("");
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<ActionFailure | null>(null);
  const key = useRef(newIdempotencyKey());
  const handle = useActionHandler();
  const ready = definitions.length > 0 && participants.length > 0;

  return (
    <Dialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
      <DialogTrigger asChild>
        <Button size="sm" className="h-8 px-2.5">
          <UserCheckIcon aria-hidden /> Assign
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Assign a position or function</DialogTitle>
          <DialogDescription>Only active participants of this unit can hold its responsibilities.</DialogDescription>
        </DialogHeader>
        {failure ? <FormError message={failure.message} correlationId={failure.correlationId} /> : null}
        {!ready ? (
          <Notice tone="neutral">
            {definitions.length === 0
              ? "Define a position or function first."
              : "This unit has no active participants to assign."}
          </Notice>
        ) : (
          <>
            <Field>
              <FieldLabel htmlFor="assign-definition">Position or function</FieldLabel>
              <Select value={definitionId} onValueChange={setDefinitionId}>
                <SelectTrigger id="assign-definition" className="w-full">
                  <SelectValue placeholder="Choose one" />
                </SelectTrigger>
                <SelectContent>
                  {definitions.map((option) => (
                    <SelectItem key={option.id} value={option.id}>
                      {option.label}
                      {option.hint ? ` (${option.hint})` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="assign-participant">Participant</FieldLabel>
              <Select value={participationId} onValueChange={setParticipationId}>
                <SelectTrigger id="assign-participant" className="w-full">
                  <SelectValue placeholder="Choose a participant" />
                </SelectTrigger>
                <SelectContent>
                  {participants.map((option) => (
                    <SelectItem key={option.id} value={option.id}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldDescription>
                If the position needs an active membership, the API checks it on assignment.
              </FieldDescription>
            </Field>
          </>
        )}
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
            Cancel
          </Button>
          <Button
            disabled={!ready || !definitionId || !participationId || pending}
            onClick={async () => {
              setPending(true);
              setFailure(null);
              const result = await handle(
                () => assignResponsibilityAction(orgSlug, definitionId, participationId, key.current),
                (data) =>
                  data.derivedGrants > 0
                    ? `Assigned. ${data.derivedGrants} unit permission(s) granted to their account.`
                    : "Assigned.",
              );
              setPending(false);
              if (result.ok) {
                key.current = newIdempotencyKey();
                setDefinitionId("");
                setParticipationId("");
                setOpen(false);
              } else setFailure(result);
            }}
          >
            {pending ? <Spinner /> : null}
            Assign
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
