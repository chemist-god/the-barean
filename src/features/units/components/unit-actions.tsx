"use client";

import { ArchiveIcon, FolderInputIcon, MoreHorizontalIcon, PencilIcon, PlusIcon } from "lucide-react";
import { useRef, useState } from "react";

import { ConfirmDialog } from "@/components/patterns/confirm-dialog";
import { FormError } from "@/components/patterns/form-error";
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
  if (unit.archived) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {canCreate ? (
        <UnitFormDialog
          orgSlug={orgSlug}
          mode={{ kind: "create", parent: { id: unit.id, name: unit.name } }}
          trigger={
            <Button variant="outline" size="sm">
              <PlusIcon aria-hidden /> Add sub-unit
            </Button>
          }
        />
      ) : null}
      {canUpdate ? (
        <UnitFormDialog
          orgSlug={orgSlug}
          mode={{ kind: "edit", unitId: unit.id, name: unit.name, classification: unit.classification }}
          trigger={
            <Button variant="outline" size="sm">
              <PencilIcon aria-hidden /> Rename
            </Button>
          }
        />
      ) : null}
      {canUpdate && moveTargets ? (
        <MoveDialog orgSlug={orgSlug} unit={unit} targets={moveTargets} />
      ) : null}
      {canArchive ? (
        <ConfirmDialog
          trigger={
            <Button variant="destructive-outline" size="sm">
              <ArchiveIcon aria-hidden /> Archive
            </Button>
          }
          title={`Archive ${unit.name}?`}
          description={
            <p>
              The unit is kept for history but can no longer take participants, positions or
              assignments.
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
      {!canCreate && !canUpdate && !canArchive ? (
        <span className="sr-only">
          <MoreHorizontalIcon aria-hidden /> No unit actions available
        </span>
      ) : null}
    </div>
  );
}

function MoveDialog({
  orgSlug,
  unit,
  targets,
}: {
  orgSlug: string;
  unit: { id: string; name: string; parentId: string | null };
  targets: MoveTarget[];
}) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(unit.parentId ?? TOP);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<ActionFailure | null>(null);
  const key = useRef(newIdempotencyKey());
  const handle = useActionHandler();
  const unchanged = value === (unit.parentId ?? TOP);

  return (
    <Dialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <FolderInputIcon aria-hidden /> Move
        </Button>
      </DialogTrigger>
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
