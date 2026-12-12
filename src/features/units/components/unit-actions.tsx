"use client";

import { ArchiveIcon, FolderInputIcon, MoreHorizontalIcon, PencilIcon, PlusIcon } from "lucide-react";
import { useRef, useState } from "react";

import { ConfirmDialog } from "@/components/patterns/confirm-dialog";
import { FormError } from "@/components/patterns/form-error";
import { newIdempotencyKey, useActionHandler } from "@/components/patterns/use-server-action";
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
import type { ActionFailure } from "@/lib/action-result";

import { archiveUnitAction, updateUnitAction } from "../actions";
import { UnitFormDialog } from "./unit-form-dialog";

const TOP = "__top__";

export type MoveTarget = { id: string; label: string };

export function UnitActions({
  orgSlug,
  unit,
  canUpdate,
  canArchive,
  canCreate,
  moveTargets,
}: {
  orgSlug: string;
  unit: { id: string; name: string; classification: string; parentId: string | null; archived: boolean };
  canUpdate: boolean;
  canArchive: boolean;
  canCreate: boolean;
  moveTargets: MoveTarget[] | null;
}) {
  const handle = useActionHandler();
  const archiveKey = useRef(newIdempotencyKey());
  const [dialog, setDialog] = useState<null | "create" | "rename" | "move" | "archive">(null);
  const openDialog = (next: NonNullable<typeof dialog>) => {
    setTimeout(() => setDialog(next), 0);
  };
  const closeDialog = (open: boolean) => {
    if (!open) setDialog(null);
  };
  if (unit.archived || (!canCreate && !canUpdate && !canArchive)) return null;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="ghost" size="icon-sm" className="size-8" aria-label={`Actions for ${unit.name}`}>
            <MoreHorizontalIcon aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-44">
          {canCreate ? (
            <DropdownMenuItem className="min-h-9" onSelect={() => openDialog("create")}>
              <PlusIcon aria-hidden /> Add sub-unit
            </DropdownMenuItem>
          ) : null}
          {canUpdate ? (
            <DropdownMenuItem className="min-h-9" onSelect={() => openDialog("rename")}>
              <PencilIcon aria-hidden /> Rename
            </DropdownMenuItem>
          ) : null}
          {canUpdate && moveTargets ? (
            <DropdownMenuItem className="min-h-9" onSelect={() => openDialog("move")}>
              <FolderInputIcon aria-hidden /> Move
            </DropdownMenuItem>
          ) : null}
          {canArchive ? (
            <DropdownMenuItem variant="destructive" className="min-h-9" onSelect={() => openDialog("archive")}>
              <ArchiveIcon aria-hidden /> Archive
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      {dialog === "create" ? (
        <UnitFormDialog
          orgSlug={orgSlug}
          open
          onOpenChange={closeDialog}
          mode={{ kind: "create", parent: { id: unit.id, name: unit.name } }}
        />
      ) : null}
      {dialog === "rename" ? (
        <UnitFormDialog
          orgSlug={orgSlug}
          open
          onOpenChange={closeDialog}
          mode={{ kind: "edit", unitId: unit.id, name: unit.name, classification: unit.classification }}
        />
      ) : null}
      {dialog === "move" && moveTargets ? (
        <MoveDialog orgSlug={orgSlug} unit={unit} targets={moveTargets} open onOpenChange={closeDialog} />
      ) : null}
      {dialog === "archive" ? (
        <ConfirmDialog
          open
          onOpenChange={closeDialog}
          title={`Archive ${unit.name}?`}
          description={
            <p>
              The unit is kept for history but can no longer take participants, positions or assignments.
            </p>
          }
          consequences="Archiving is refused while the unit has active sub-units or open participations."
          confirmLabel="Archive unit"
          destructive
          onConfirm={() =>
            handle(() => archiveUnitAction(orgSlug, unit.id, archiveKey.current), `${unit.name} archived.`)
          }
        />
      ) : null}
    </>
  );
}

function MoveDialog({
  orgSlug,
  unit,
  targets,
  open: controlledOpen,
  onOpenChange,
}: {
  orgSlug: string;
  unit: { id: string; name: string; parentId: string | null };
  targets: MoveTarget[];
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = controlledOpen ?? uncontrolledOpen;
  const setOpen = (next: boolean) => {
    if (controlledOpen === undefined) setUncontrolledOpen(next);
    onOpenChange?.(next);
  };
  const [value, setValue] = useState(unit.parentId ?? TOP);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<ActionFailure | null>(null);
  const key = useRef(newIdempotencyKey());
  const handle = useActionHandler();
  const unchanged = value === (unit.parentId ?? TOP);

  return (
    <Dialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
      {controlledOpen === undefined ? (
        <DialogTrigger asChild>
          <Button variant="outline" size="sm">
            <FolderInputIcon aria-hidden /> Move
          </Button>
        </DialogTrigger>
      ) : null}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Move {unit.name}</DialogTitle>
          <DialogDescription>
            Its sub-units move with it. Participants and positions stay with the unit.
          </DialogDescription>
        </DialogHeader>
        {failure ? <FormError message={failure.message} correlationId={failure.correlationId} /> : null}
        <Field>
          <FieldLabel htmlFor="move-parent">New parent</FieldLabel>
          <Select value={value} onValueChange={setValue}>
            <SelectTrigger id="move-parent" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={TOP}>Top level (no parent)</SelectItem>
              {targets.map((target) => (
                <SelectItem key={target.id} value={target.id}>
                  {target.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldDescription>A unit cannot move under itself or its own sub-units.</FieldDescription>
        </Field>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
            Cancel
          </Button>
          <Button
            disabled={pending || unchanged}
            onClick={async () => {
              setPending(true);
              setFailure(null);
              const result = await handle(
                () =>
                  updateUnitAction(
                    orgSlug,
                    unit.id,
                    { parentId: value === TOP ? null : value },
                    key.current,
                  ),
                `${unit.name} moved.`,
              );
              setPending(false);
              if (result.ok) {
                key.current = newIdempotencyKey();
                setOpen(false);
              } else setFailure(result);
            }}
          >
            {pending ? <Spinner /> : null}
            Move unit
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
