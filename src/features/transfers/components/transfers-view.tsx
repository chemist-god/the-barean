"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowRightIcon, ArrowLeftRightIcon, BadgeCheckIcon, CircleSlashIcon, MoreHorizontalIcon, Undo2Icon } from "lucide-react";
import Link from "next/link";
import { useId, useRef, useState } from "react";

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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { NativeSelect } from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { PersonPicker } from "@/features/people/components/person-picker";
import type { PersonHit } from "@/features/people/use-people-search";
import type { ActionFailure } from "@/lib/action-result";
import { formatDate } from "@/lib/format";

import { decideTransferAction, requestTransferAction } from "../actions";
import type { Transfer, TransferType } from "../schemas";

type Scope = { orgSlug: string; organizationId: string; sessionId: string };
export type TransferUnit = { id: string; name: string; classification: string; classificationLabel: string; path: string };
type Decision = "approve" | "reject" | "cancel";

export function TransferList({
  orgSlug,
  items,
  can,
}: {
  orgSlug: string;
  items: Transfer[];
  can: { approve: boolean; request: boolean; readPeople: boolean };
}) {
  return (
    <ul className="divide-y">
      {items.map((t) => (
        <li key={t.id} className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-x-2">
              {t.personName ? (
                can.readPeople ? (
                  <Link href={`/o/${orgSlug}/people/${t.personId}`} className="font-medium hover:text-primary hover:underline">
                    {t.personName}
                  </Link>
                ) : (
                  <span className="font-medium">{t.personName}</span>
                )
              ) : (
                <span className="font-medium text-muted-foreground">Person not visible to you</span>
              )}
              <span className="text-sm text-muted-foreground">{t.typeName}</span>
            </div>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-sm text-foreground/85">
              {t.mode === "MOVE" ? (
                <>
                  <span className="truncate">{t.sourceUnitName ?? "Unknown unit"}</span>
                  <ArrowRightIcon className="size-3.5 shrink-0 text-muted-foreground" aria-label="to" />
                </>
              ) : (
                <span className="text-muted-foreground">Joins</span>
              )}
              <span className="truncate font-medium">{t.targetUnitName}</span>
            </p>
            {t.note || t.decisionNote ? (
              <p className="mt-1 text-[13px] text-pretty text-muted-foreground">
                {t.note ? <>“{t.note}”</> : null}
                {t.note && t.decisionNote ? " · " : null}
                {t.decisionNote ? <>Decision: “{t.decisionNote}”</> : null}
              </p>
            ) : null}
          </div>
          <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
            <span className="text-xs text-muted-foreground tabular-nums">
              {t.decidedAt ? `Decided ${formatDate(t.decidedAt)}` : `Requested ${formatDate(t.requestedAt)}`}
            </span>
            <div className="flex items-center gap-1">
              <StatusBadge kind="transfer" status={t.status} />
              {t.status === "REQUESTED" && (can.approve || can.request) ? (
                <TransferMenu orgSlug={orgSlug} transfer={t} canApprove={can.approve} canCancel={can.request} />
              ) : (
                <span className="size-8" aria-hidden />
              )}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

function TransferMenu({
  orgSlug,
  transfer,
  canApprove,
  canCancel,
}: {
  orgSlug: string;
  transfer: Transfer;
  canApprove: boolean;
  canCancel: boolean;
}) {
  const [decision, setDecision] = useState<Decision | null>(null);
  const open = (next: Decision) => setTimeout(() => setDecision(next), 0);
  const who = transfer.personName ?? "this person";
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" className="size-8" aria-label={`Actions for the transfer of ${who}`}>
            <MoreHorizontalIcon aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-44">
          {canApprove ? (
            <>
              <DropdownMenuItem className="min-h-9" onSelect={() => open("approve")}>
                <BadgeCheckIcon aria-hidden /> Approve
              </DropdownMenuItem>
              <DropdownMenuItem className="min-h-9" onSelect={() => open("reject")}>
                <CircleSlashIcon aria-hidden /> Decline
              </DropdownMenuItem>
            </>
          ) : null}
          {canCancel ? (
            <DropdownMenuItem variant="destructive" className="min-h-9" onSelect={() => open("cancel")}>
              <Undo2Icon aria-hidden /> Withdraw request
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      {decision ? (
        <DecisionDialog orgSlug={orgSlug} transfer={transfer} decision={decision} onClose={() => setDecision(null)} />
      ) : null}
    </>
  );
}

const DECISIONS: Record<Decision, { title: string; confirm: string; done: string; destructive: boolean }> = {
  approve: { title: "Approve this transfer?", confirm: "Approve transfer", done: "Transfer approved.", destructive: false },
  reject: { title: "Decline this transfer?", confirm: "Decline", done: "Transfer declined.", destructive: true },
  cancel: { title: "Withdraw this request?", confirm: "Withdraw", done: "Request withdrawn.", destructive: true },
};

function DecisionDialog({
  orgSlug,
  transfer,
  decision,
  onClose,
}: {
  orgSlug: string;
  transfer: Transfer;
  decision: Decision;
  onClose: () => void;
}) {
  const id = useId();
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<ActionFailure | null>(null);
  const key = useRef(newIdempotencyKey());
  const handle = useActionHandler();
  const copy = DECISIONS[decision];
  const who = transfer.personName ?? "This person";
  const effect =
    decision === "approve"
      ? transfer.mode === "MOVE"
        ? `${who} leaves ${transfer.sourceUnitName ?? "their current unit"} and joins ${transfer.targetUnitName}. Positions held in the unit they leave end with it.`
        : `${who} joins ${transfer.targetUnitName} and keeps every unit they belong to now.`
      : decision === "reject"
        ? `${who} stays where they are. The request is kept on record as declined.`
        : `The request is withdrawn and kept on record. Nothing about ${who.toLowerCase() === "this person" ? "them" : who} changes.`;

  return (
    <Dialog open onOpenChange={(next) => !next && !pending && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{copy.title}</DialogTitle>
          <DialogDescription>{transfer.typeName}</DialogDescription>
        </DialogHeader>
        <p className="text-sm text-pretty">{effect}</p>
        {failure ? <FormError message={failure.message} correlationId={failure.correlationId} /> : null}
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-note`} className="text-sm font-medium">
            Note <span className="font-normal text-muted-foreground">(optional)</span>
          </label>
          <Textarea id={`${id}-note`} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={3} />
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={pending}>
            Keep as is
          </Button>
          <Button
            variant={copy.destructive ? "destructive" : "default"}
            disabled={pending}
            onClick={async () => {
              setPending(true);
              setFailure(null);
              const result = await handle(
                () => decideTransferAction(orgSlug, transfer.id, decision, note, key.current),
                copy.done,
              );
              setPending(false);
              if (result.ok) onClose();
              else setFailure(result);
            }}
          >
            {pending ? <Spinner /> : null}
            {copy.confirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

type OpenParticipation = { id: string; unitId: string; status: "PENDING" | "ACTIVE" | "INACTIVE" };

export function NewTransferDialog({
  scope,
  types,
  units,
  canSearch,
  canReadParticipation,
}: {
  scope: Scope;
  types: TransferType[];
  units: TransferUnit[];
  canSearch: boolean;
  canReadParticipation: boolean;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [typeId, setTypeId] = useState(types.length === 1 ? types[0]!.id : "");
  const [person, setPerson] = useState<PersonHit | null>(null);
  const [sourceId, setSourceId] = useState("");
  const [targetId, setTargetId] = useState("");
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<ActionFailure | null>(null);
  const key = useRef(newIdempotencyKey());
  const handle = useActionHandler();

  const type = types.find((t) => t.id === typeId) ?? null;
  const unitById = new Map(units.map((u) => [u.id, u]));
  const needsSource = type?.mode === "MOVE";

  const participations = useQuery({
    queryKey: ["participations", scope.organizationId, scope.sessionId, person?.id],
    enabled: open && !!person && needsSource && canReadParticipation,
    queryFn: async ({ signal }) => {
      const res = await fetch(`/api/o/${scope.orgSlug}/people/${person!.id}/participations`, { signal });
      if (!res.ok) throw new Error(String(res.status));
      return (await res.json()) as { items: OpenParticipation[] };
    },
    staleTime: 30_000,
  });

  const fits = (classification: string, allowed: string[]) => allowed.length === 0 || allowed.includes(classification);
  const sources = (participations.data?.items ?? []).filter((p) => {
    const unit = unitById.get(p.unitId);
    return unit && type && fits(unit.classification, type.sourceClassifications);
  });
  const source = sources.find((p) => p.id === sourceId) ?? null;
  const targets = type
    ? units.filter((u) => fits(u.classification, type.targetClassifications) && u.id !== source?.unitId)
    : [];
  const ready = !!type && !!person && !!targetId && (!needsSource || !!source);

  const reset = () => {
    setPerson(null);
    setSourceId("");
    setTargetId("");
    setNote("");
    setFailure(null);
    key.current = newIdempotencyKey();
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
      <DialogTrigger asChild>
        <Button>
          <ArrowLeftRightIcon aria-hidden /> New transfer
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New transfer</DialogTitle>
          <DialogDescription>
            {type
              ? type.requiresApproval
                ? "This kind of transfer waits for approval before anything changes."
                : "This kind of transfer takes effect as soon as you submit it."
              : "Choose what kind of transfer this is."}
          </DialogDescription>
        </DialogHeader>
        {failure ? <FormError message={failure.message} correlationId={failure.correlationId} /> : null}
        <div className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Kind of transfer
            <NativeSelect
              value={typeId}
              onChange={(e) => {
                setTypeId(e.target.value);
                setSourceId("");
                setTargetId("");
              }}
            >
              <option value="" disabled>
                Choose…
              </option>
              {types.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </NativeSelect>
            {type?.description ? <span className="text-[13px] font-normal text-muted-foreground">{type.description}</span> : null}
          </label>

          {canSearch ? (
            person ? (
              <div className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5">
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">Person</p>
                  <p className="truncate font-medium">{person.fullName}</p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setPerson(null);
                    setSourceId("");
                  }}
                >
                  Change
                </Button>
              </div>
            ) : (
              <PersonPicker scope={scope} label="Person" selected={person} onSelect={setPerson} />
            )
          ) : (
            <p className="text-sm text-muted-foreground">Choosing a person needs people search, which your access does not include.</p>
          )}

          {needsSource && person ? (
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              Moving from
              {!canReadParticipation ? (
                <span className="text-[13px] font-normal text-muted-foreground">
                  Seeing where someone belongs needs participation access, which your role does not include.
                </span>
              ) : participations.isPending ? (
                <span className="flex items-center gap-2 text-[13px] font-normal text-muted-foreground">
                  <Spinner /> Finding their units…
                </span>
              ) : participations.isError ? (
                <span className="text-[13px] font-normal text-destructive">We couldn’t load their units. Try again.</span>
              ) : sources.length === 0 ? (
                <span className="text-[13px] font-normal text-muted-foreground">
                  {person.fullName} doesn’t belong to a unit this transfer moves people out of.
                </span>
              ) : (
                <NativeSelect value={sourceId} onChange={(e) => setSourceId(e.target.value)}>
                  <option value="" disabled>
                    Choose…
                  </option>
                  {sources.map((p) => {
                    const unit = unitById.get(p.unitId)!;
                    return (
                      <option key={p.id} value={p.id}>
                        {unit.name} · {unit.classificationLabel}
                        {p.status === "PENDING" ? " (awaiting approval)" : ""}
                      </option>
                    );
                  })}
                </NativeSelect>
              )}
            </label>
          ) : null}

          {type ? (
            <label htmlFor={`${id}-target`} className="flex flex-col gap-1.5 text-sm font-medium">
              {needsSource ? "Moving to" : "Joining"}
              <NativeSelect id={`${id}-target`} value={targetId} onChange={(e) => setTargetId(e.target.value)}>
                <option value="" disabled>
                  {targets.length === 0 ? "No units fit this transfer" : "Choose…"}
                </option>
                {targets.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} · {u.classificationLabel}
                    {u.path ? ` (${u.path})` : ""}
                  </option>
                ))}
              </NativeSelect>
            </label>
          ) : null}

          <label className="flex flex-col gap-1.5 text-sm font-medium">
            <span>
              Note <span className="font-normal text-muted-foreground">(optional)</span>
            </span>
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={2} />
          </label>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
            Cancel
          </Button>
          <Button
            disabled={!ready || pending}
            onClick={async () => {
              if (!ready || !type || !person) return;
              setPending(true);
              setFailure(null);
              const result = await handle(
                () =>
                  requestTransferAction(
                    scope.orgSlug,
                    {
                      transferTypeId: type.id,
                      personId: person.id,
                      sourceParticipationId: needsSource ? (source?.id ?? null) : null,
                      targetUnitId: targetId,
                      note: note.trim() || null,
                    },
                    key.current,
                  ),
                (data) => (data.status === "COMPLETED" ? `${person.fullName} transferred.` : `Transfer requested for ${person.fullName}.`),
              );
              setPending(false);
              if (result.ok) {
                reset();
                setOpen(false);
              } else setFailure(result);
            }}
          >
            {pending ? <Spinner /> : null}
            {type && !type.requiresApproval ? "Transfer now" : "Request transfer"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
