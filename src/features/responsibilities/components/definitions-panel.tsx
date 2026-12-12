"use client";

import { ArchiveIcon, KeyRoundIcon, MoreHorizontalIcon, PencilIcon, PlusIcon } from "lucide-react";
import { useRef, useState } from "react";

import { ConfirmDialog } from "@/components/patterns/confirm-dialog";
import { FormError } from "@/components/patterns/form-error";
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
import { Checkbox } from "@/components/ui/checkbox";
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
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Spinner } from "@/components/ui/spinner";
import type { ActionFailure, ActionResult } from "@/lib/action-result";
import { actionLabel, DERIVABLE_ACTIONS } from "@/lib/format";

import {
  archiveDefinitionAction,
  defineResponsibilityAction,
  setDefinitionPermissionsAction,
  updateDefinitionAction,
} from "../actions";
import type { Definition } from "../schemas";

const ELIGIBILITY_LABEL = {
  NONE: "Anyone participating",
  ACTIVE_MEMBERSHIP: "Active members only",
} as const;

export function DefinitionsPanel({
  orgSlug,
  unitId,
  definitions,
  can,
  archived,
}: {
  orgSlug: string;
  unitId: string;
  definitions: Definition[];
  can: { define: boolean; editTemplate: boolean };
  archived: boolean;
}) {
  const handle = useActionHandler();
  const archiveKeys = useRef(new Map<string, string>());
  const keyFor = (id: string) => {
    if (!archiveKeys.current.has(id)) archiveKeys.current.set(id, newIdempotencyKey());
    return archiveKeys.current.get(id)!;
  };

  return (
    <div className="flex flex-col gap-5">
      {!archived && can.define ? (
        <div className="flex justify-end">
          <DefinitionDialog orgSlug={orgSlug} unitId={unitId} mode={{ kind: "create" }} />
        </div>
      ) : null}
      {definitions.length === 0 ? (
        <p className="text-sm text-muted-foreground">No positions or functions defined yet.</p>
      ) : (
        <ul className="flex flex-col divide-y">
          {definitions.map((definition) => (
            <li key={definition.id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 font-medium">
                    {definition.title}
                    <Badge variant="primary-light" size="sm">
                      {definition.kind === "POSITION" ? "Position" : "Function"}
                    </Badge>
                    {definition.status === "ARCHIVED" ? <StatusBadge kind="definition" status="ARCHIVED" /> : null}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Eligibility: {ELIGIBILITY_LABEL[definition.eligibility]}
                  </p>
                </div>
                {definition.status === "ACTIVE" && !archived && (can.define || can.editTemplate) ? (
                  <DefinitionMenu
                    orgSlug={orgSlug}
                    unitId={unitId}
                    definition={definition}
                    canDefine={can.define}
                    canEditTemplate={can.editTemplate}
                    onArchive={() =>
                      handle(
                        () => archiveDefinitionAction(orgSlug, definition.id, keyFor(definition.id)),
                        `${definition.title} archived.`,
                      )
                    }
                  />
                ) : null}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-medium text-muted-foreground">Holders receive on this unit:</span>
                {definition.permissions.length === 0 ? (
                  <span className="text-xs text-muted-foreground">nothing</span>
                ) : (
                  definition.permissions.map((action) => (
                    <Badge key={action} variant="outline" size="sm">
                      {actionLabel(action)}
                    </Badge>
                  ))
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function DefinitionMenu({
  orgSlug,
  unitId,
  definition,
  canDefine,
  canEditTemplate,
  onArchive,
}: {
  orgSlug: string;
  unitId: string;
  definition: Definition;
  canDefine: boolean;
  canEditTemplate: boolean;
  onArchive: () => Promise<ActionResult<unknown>>;
}) {
  const [action, setAction] = useState<null | "edit" | "permissions" | "archive">(null);
  const openAction = (next: NonNullable<typeof action>) => {
    setTimeout(() => setAction(next), 0);
  };
  const close = (open: boolean) => {
    if (!open) setAction(null);
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="ghost" size="icon-sm" className="size-8" aria-label={`Actions for ${definition.title}`}>
            <MoreHorizontalIcon aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-44">
          {canDefine ? (
            <DropdownMenuItem className="min-h-9" onSelect={() => openAction("edit")}>
              <PencilIcon aria-hidden /> Edit
            </DropdownMenuItem>
          ) : null}
          {canEditTemplate ? (
            <DropdownMenuItem className="min-h-9" onSelect={() => openAction("permissions")}>
              <KeyRoundIcon aria-hidden /> Permissions
            </DropdownMenuItem>
          ) : null}
          {canDefine ? (
            <DropdownMenuItem variant="destructive" className="min-h-9" onSelect={() => openAction("archive")}>
              <ArchiveIcon aria-hidden /> Archive
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      {action === "edit" ? (
        <DefinitionDialog orgSlug={orgSlug} unitId={unitId} mode={{ kind: "edit", definition }} open onOpenChange={close} />
      ) : null}
      {action === "permissions" ? <TemplateDialog orgSlug={orgSlug} definition={definition} open onOpenChange={close} /> : null}
      {action === "archive" ? (
        <ConfirmDialog
          open
          onOpenChange={close}
          title={`Archive ${definition.title}?`}
          description={<p>No one can be newly assigned to it. History is kept.</p>}
          consequences="Archiving is refused while it has active assignments. Revoke them first."
          confirmLabel="Archive"
          destructive
          onConfirm={onArchive}
        />
      ) : null}
    </>
  );
}

function DefinitionDialog({
  orgSlug,
  unitId,
  mode,
  open: controlledOpen,
  onOpenChange,
}: {
  orgSlug: string;
  unitId: string;
  mode: { kind: "create" } | { kind: "edit"; definition: Definition };
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const editing = mode.kind === "edit" ? mode.definition : null;
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = controlledOpen ?? uncontrolledOpen;
  const setOpen = (next: boolean) => {
    if (controlledOpen === undefined) setUncontrolledOpen(next);
    onOpenChange?.(next);
  };
  const [kind, setKind] = useState<"POSITION" | "FUNCTION">(editing?.kind ?? "POSITION");
  const [title, setTitle] = useState(editing?.title ?? "");
  const [eligibility, setEligibility] = useState<"NONE" | "ACTIVE_MEMBERSHIP">(editing?.eligibility ?? "NONE");
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<ActionFailure | null>(null);
  const key = useRef(newIdempotencyKey());
  const handle = useActionHandler();

  return (
    <Dialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
      {controlledOpen === undefined ? (
      <DialogTrigger asChild>
        {editing ? (
          <Button size="sm" variant="outline" className="h-8">
            <PencilIcon aria-hidden /> Edit
          </Button>
        ) : (
          <Button size="sm" className="h-8 px-2.5" aria-label="Define a position or function">
            <PlusIcon aria-hidden /> Define
          </Button>
        )}
      </DialogTrigger>
      ) : null}
      <DialogContent>
        <form
          className="flex flex-col gap-4"
          onSubmit={async (event) => {
            event.preventDefault();
            setPending(true);
            setFailure(null);
            const result = editing
              ? await handle(() => {
                  const patch: { title?: string; eligibility?: string } = {};
                  if (title.trim() !== editing.title) patch.title = title;
                  if (eligibility !== editing.eligibility) patch.eligibility = eligibility;
                  return updateDefinitionAction(orgSlug, editing.id, patch, key.current);
                }, "Saved.")
              : await handle(
                  () => defineResponsibilityAction(orgSlug, unitId, { kind, title, eligibility }, key.current),
                  `${title.trim()} defined.`,
                );
            setPending(false);
            if (result.ok) {
              key.current = newIdempotencyKey();
              setOpen(false);
              if (!editing) setTitle("");
            } else setFailure(result);
          }}
        >
          <DialogHeader>
            <DialogTitle>{editing ? `Edit ${editing.title}` : "Define a position or function"}</DialogTitle>
            <DialogDescription>
              A position is a named role (such as Head of department); a function is a duty (such as Photography).
            </DialogDescription>
          </DialogHeader>
          {failure ? (
            <FormError
              message={failure.fieldErrors ? Object.values(failure.fieldErrors)[0] ?? failure.message : failure.message}
              correlationId={failure.correlationId}
            />
          ) : null}
          {!editing ? (
            <Field>
              <FieldLabel id="def-kind-label">Kind</FieldLabel>
              <RadioGroup
                aria-labelledby="def-kind-label"
                value={kind}
                onValueChange={(value) => setKind(value === "FUNCTION" ? "FUNCTION" : "POSITION")}
                className="flex gap-4"
              >
                <label className="flex items-center gap-2 text-sm">
                  <RadioGroupItem value="POSITION" /> Position
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <RadioGroupItem value="FUNCTION" /> Function
                </label>
              </RadioGroup>
            </Field>
          ) : null}
          <Field>
            <FieldLabel htmlFor="def-title">Title</FieldLabel>
            <Input id="def-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={150} required />
          </Field>
          <Field>
            <FieldLabel id="def-elig-label">Who can be assigned</FieldLabel>
            <RadioGroup
              aria-labelledby="def-elig-label"
              value={eligibility}
              onValueChange={(value) => setEligibility(value === "ACTIVE_MEMBERSHIP" ? "ACTIVE_MEMBERSHIP" : "NONE")}
              className="flex flex-col gap-2"
            >
              <label className="flex items-center gap-2 text-sm">
                <RadioGroupItem value="NONE" /> {ELIGIBILITY_LABEL.NONE}
              </label>
              <label className="flex items-center gap-2 text-sm">
                <RadioGroupItem value="ACTIVE_MEMBERSHIP" /> {ELIGIBILITY_LABEL.ACTIVE_MEMBERSHIP}
              </label>
            </RadioGroup>
            <FieldDescription>Applies to new assignments only.</FieldDescription>
          </Field>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending || title.trim().length === 0}>
              {pending ? <Spinner /> : null}
              {editing ? "Save" : "Define"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Unit-level actions only (backend derivablePermissions). Needs access.grant. */
function TemplateDialog({
  orgSlug,
  definition,
  open: controlledOpen,
  onOpenChange,
}: {
  orgSlug: string;
  definition: Definition;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = controlledOpen ?? uncontrolledOpen;
  const setOpen = (next: boolean) => {
    if (controlledOpen === undefined) setUncontrolledOpen(next);
    onOpenChange?.(next);
  };
  const [selected, setSelected] = useState<Set<string>>(new Set(definition.permissions));
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<ActionFailure | null>(null);
  const key = useRef(newIdempotencyKey());
  const handle = useActionHandler();

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        setOpen(next);
        if (next) setSelected(new Set(definition.permissions));
      }}
    >
      {controlledOpen === undefined ? (
        <DialogTrigger asChild>
          <Button size="sm" variant="outline">
            <KeyRoundIcon aria-hidden /> Permissions
          </Button>
        </DialogTrigger>
      ) : null}
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>What holders of {definition.title} can do</DialogTitle>
          <DialogDescription>
            Every current and future holder receives these actions on this unit only. Organization
            powers (people, membership, access, audit) can never come from a position.
          </DialogDescription>
        </DialogHeader>
        {failure ? <FormError message={failure.message} correlationId={failure.correlationId} /> : null}
        <fieldset className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <legend className="sr-only">Unit actions</legend>
          {DERIVABLE_ACTIONS.map((action) => (
            <label key={action} className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm">
              <Checkbox
                checked={selected.has(action)}
                onCheckedChange={(value) =>
                  setSelected((current) => {
                    const next = new Set(current);
                    if (value === true) next.add(action);
                    else next.delete(action);
                    return next;
                  })
                }
              />
              {actionLabel(action)}
            </label>
          ))}
        </fieldset>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
            Cancel
          </Button>
          <Button
            disabled={pending}
            onClick={async () => {
              setPending(true);
              setFailure(null);
              const result = await handle(
                () => setDefinitionPermissionsAction(orgSlug, definition.id, [...selected], key.current),
                "Permissions saved. Holders' access is updated.",
              );
              setPending(false);
              if (result.ok) {
                key.current = newIdempotencyKey();
                setOpen(false);
              } else setFailure(result);
            }}
          >
            {pending ? <Spinner /> : null}
            Save permissions
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
