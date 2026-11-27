"use client";

import { ArchiveIcon, KeyRoundIcon, PencilIcon, PlusIcon } from "lucide-react";
import { useRef, useState } from "react";

import { ConfirmDialog } from "@/components/patterns/confirm-dialog";
import { FormError } from "@/components/patterns/form-error";
import { StatusBadge } from "@/components/patterns/status-badge";
import { newIdempotencyKey, useActionHandler } from "@/components/patterns/use-server-action";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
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
import type { ActionFailure } from "@/lib/action-result";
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
        <div>
          <DefinitionDialog orgSlug={orgSlug} unitId={unitId} mode={{ kind: "create" }} />
        </div>
      ) : null}
      {definitions.length === 0 ? (
        <p className="text-sm text-muted-foreground">No positions or functions defined yet.</p>
      ) : (
        <ul className="flex flex-col divide-y">
          {definitions.map((definition) => (
            <li key={definition.id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 font-medium">
                    {definition.title}
                    <Badge variant="primary-light">{definition.kind === "POSITION" ? "Position" : "Function"}</Badge>
                    {definition.status === "ARCHIVED" ? <StatusBadge kind="definition" status="ARCHIVED" /> : null}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Eligibility: {ELIGIBILITY_LABEL[definition.eligibility]}
                  </p>
                </div>
                {definition.status === "ACTIVE" && !archived ? (
                  <div className="flex flex-wrap gap-2">
                    {can.define ? (
                      <DefinitionDialog orgSlug={orgSlug} unitId={unitId} mode={{ kind: "edit", definition }} />
                    ) : null}
                    {can.editTemplate ? <TemplateDialog orgSlug={orgSlug} definition={definition} /> : null}
                    {can.define ? (
                      <ConfirmDialog
                        trigger={
                          <Button size="sm" variant="destructive-outline">
                            <ArchiveIcon aria-hidden /> Archive
                          </Button>
                        }
                        title={`Archive ${definition.title}?`}
                        description={<p>No one can be newly assigned to it. History is kept.</p>}
                        consequences="Archiving is refused while it has active assignments. Revoke them first."
                        confirmLabel="Archive"
                        destructive
                        onConfirm={() =>
                          handle(
                            () => archiveDefinitionAction(orgSlug, definition.id, keyFor(definition.id)),
                            `${definition.title} archived.`,
                          )
                        }
                      />
                    ) : null}
                  </div>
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

function DefinitionDialog({
  orgSlug,
  unitId,
  mode,
}: {
  orgSlug: string;
  unitId: string;
  mode: { kind: "create" } | { kind: "edit"; definition: Definition };
}) {
  const editing = mode.kind === "edit" ? mode.definition : null;
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<"POSITION" | "FUNCTION">(editing?.kind ?? "POSITION");
  const [title, setTitle] = useState(editing?.title ?? "");
  const [eligibility, setEligibility] = useState<"NONE" | "ACTIVE_MEMBERSHIP">(editing?.eligibility ?? "NONE");
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<ActionFailure | null>(null);
  const key = useRef(newIdempotencyKey());
  const handle = useActionHandler();

  return (
    <Dialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
      <DialogTrigger asChild>
        {editing ? (
          <Button size="sm" variant="outline">
            <PencilIcon aria-hidden /> Edit
          </Button>
        ) : (
          <Button>
            <PlusIcon aria-hidden /> Define position or function
          </Button>
        )}
      </DialogTrigger>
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
function TemplateDialog({ orgSlug, definition }: { orgSlug: string; definition: Definition }) {
  const [open, setOpen] = useState(false);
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
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <KeyRoundIcon aria-hidden /> Permissions
        </Button>
      </DialogTrigger>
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
