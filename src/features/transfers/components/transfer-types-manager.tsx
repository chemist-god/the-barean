"use client";

import { ArchiveIcon, ArrowRightIcon, MoreHorizontalIcon, PencilIcon, PlusIcon } from "lucide-react";
import { useId, useRef, useState } from "react";

import { ConfirmDialog } from "@/components/patterns/confirm-dialog";
import { FormError } from "@/components/patterns/form-error";
import { StatusBadge } from "@/components/patterns/status-badge";
import { newIdempotencyKey, useActionHandler } from "@/components/patterns/use-server-action";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { ActionFailure } from "@/lib/action-result";
import { cn } from "@/lib/utils";

import { archiveTransferTypeAction, changeTransferTypeAction, defineTransferTypeAction } from "../actions";
import type { TransferMode, TransferType, TransferTypeInput } from "../schemas";

type Classification = { value: string; label: string };

function listText(values: string[], labels: Map<string, string>, any: string) {
  return values.length === 0 ? any : values.map((v) => labels.get(v) ?? v).join(", ");
}

export function TransferTypesManager({
  orgSlug,
  types,
  classifications,
}: {
  orgSlug: string;
  types: TransferType[];
  classifications: Classification[];
}) {
  const [editing, setEditing] = useState<TransferType | "new" | null>(null);
  const [archiving, setArchiving] = useState<TransferType | null>(null);
  const handle = useActionHandler();
  const labels = new Map(classifications.map((c) => [c.value, c.label]));
  const active = types.filter((t) => t.status === "ACTIVE");
  const archived = types.filter((t) => t.status === "ARCHIVED");

  const row = (t: TransferType) => (
    <li key={t.id} className="flex items-start gap-3 px-4 py-3.5">
      <div className="min-w-0 flex-1">
        <p className="font-medium">{t.name}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-sm text-foreground/85">
          {t.mode === "MOVE" ? (
            <>
              <span>{listText(t.sourceClassifications, labels, "Any unit")}</span>
              <ArrowRightIcon className="size-3.5 text-muted-foreground" aria-label="to" />
              <span>{listText(t.targetClassifications, labels, "any unit")}</span>
            </>
          ) : (
            <span>Joins {listText(t.targetClassifications, labels, "any unit").toLowerCase()} and keeps current units</span>
          )}
        </p>
        <p className="text-[13px] text-muted-foreground">
          {t.requiresApproval ? "Waits for approval" : "Takes effect at once"}
          {t.description ? ` · ${t.description}` : ""}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {t.status === "ARCHIVED" ? <StatusBadge kind="catalogue" status="ARCHIVED" /> : null}
        {t.status === "ACTIVE" ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" className="size-8" aria-label={`Actions for ${t.name}`}>
                <MoreHorizontalIcon aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-40">
              <DropdownMenuItem className="min-h-9" onSelect={() => setTimeout(() => setEditing(t), 0)}>
                <PencilIcon aria-hidden /> Edit
              </DropdownMenuItem>
              <DropdownMenuItem variant="destructive" className="min-h-9" onSelect={() => setTimeout(() => setArchiving(t), 0)}>
                <ArchiveIcon aria-hidden /> Archive
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>
    </li>
  );

  return (
    <section aria-labelledby="transfer-types" className="max-w-4xl overflow-hidden rounded-[14px] border bg-card">
      <header className="flex flex-col gap-3 border-b px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="transfer-types" className="font-heading text-base leading-6 font-semibold">
            Transfer types
          </h2>
          <p className="text-[13px] text-pretty text-muted-foreground">
            Each type says where people move from and to, and whether someone must approve it.
          </p>
        </div>
        <Button size="sm" className="self-start sm:self-auto" onClick={() => setEditing("new")}>
          <PlusIcon aria-hidden /> New type
        </Button>
      </header>
      {active.length === 0 ? (
        <p className="px-4 py-6 text-sm text-muted-foreground">
          No transfer types yet. Start with the moves your church makes most, such as from one house church to another.
        </p>
      ) : (
        <ul className="divide-y">{active.map(row)}</ul>
      )}
      {archived.length > 0 ? (
        <details className="border-t">
          <summary className="cursor-pointer px-4 py-3 text-sm font-medium text-muted-foreground">Archived ({archived.length})</summary>
          <ul className="divide-y border-t">{archived.map(row)}</ul>
        </details>
      ) : null}

      {editing ? (
        <TransferTypeDialog
          orgSlug={orgSlug}
          type={editing === "new" ? null : editing}
          classifications={classifications}
          onClose={() => setEditing(null)}
        />
      ) : null}
      {archiving ? (
        <ConfirmDialog
          open
          onOpenChange={(next) => !next && setArchiving(null)}
          title={`Archive “${archiving.name}”?`}
          description={<>No new transfers of this type can be made. Past transfers keep it.</>}
          confirmLabel="Archive"
          destructive
          onConfirm={() => handle(() => archiveTransferTypeAction(orgSlug, archiving.id), "Transfer type archived.")}
        />
      ) : null}
    </section>
  );
}

function TransferTypeDialog({
  orgSlug,
  type,
  classifications,
  onClose,
}: {
  orgSlug: string;
  type: TransferType | null;
  classifications: Classification[];
  onClose: () => void;
}) {
  const id = useId();
  const [form, setForm] = useState<TransferTypeInput>(
    type
      ? {
          name: type.name,
          description: type.description,
          mode: type.mode,
          sourceClassifications: type.sourceClassifications,
          targetClassifications: type.targetClassifications,
          requiresApproval: type.requiresApproval,
        }
      : { name: "", description: null, mode: "MOVE", sourceClassifications: [], targetClassifications: [], requiresApproval: true },
  );
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<ActionFailure | null>(null);
  const key = useRef(newIdempotencyKey());
  const handle = useActionHandler();
  const set = <K extends keyof TransferTypeInput>(k: K, v: TransferTypeInput[K]) => setForm((f) => ({ ...f, [k]: v }));
  const valid = form.name.trim().length > 0;

  return (
    <Dialog open onOpenChange={(next) => !next && !pending && onClose()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{type ? "Edit transfer type" : "New transfer type"}</DialogTitle>
          <DialogDescription>Changes apply to new transfers. Ones already made keep what they did.</DialogDescription>
        </DialogHeader>
        {failure ? <FormError message={failure.message} correlationId={failure.correlationId} /> : null}
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-name`} className="text-sm font-medium">
              Name
            </label>
            <Input
              id={`${id}-name`}
              value={form.name}
              maxLength={80}
              placeholder="e.g. House church to house church"
              onChange={(e) => set("name", e.target.value)}
            />
          </div>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1.5 text-sm font-medium">What it does</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {(
                [
                  ["MOVE", "Move", "Leaves one unit and joins another. Positions held in the old unit end."],
                  ["ADD", "Add", "Joins another unit and keeps every unit they belong to now."],
                ] as [TransferMode, string, string][]
              ).map(([mode, title, text]) => (
                <label
                  key={mode}
                  className={cn(
                    "flex cursor-pointer gap-2.5 rounded-lg border p-3 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                    form.mode === mode ? "border-primary bg-primary/5" : "hover:bg-muted/40",
                  )}
                >
                  <input
                    type="radio"
                    name={`${id}-mode`}
                    value={mode}
                    checked={form.mode === mode}
                    onChange={() => set("mode", mode)}
                    className="mt-0.5 accent-primary"
                  />
                  <span>
                    <span className="block font-medium">{title}</span>
                    <span className="text-[13px] text-muted-foreground">{text}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          {form.mode === "MOVE" ? (
            <ClassificationChoice
              legend="Moves people out of"
              hint="Leave all unticked to allow any unit."
              options={classifications}
              value={form.sourceClassifications}
              onChange={(v) => set("sourceClassifications", v)}
            />
          ) : null}
          <ClassificationChoice
            legend={form.mode === "MOVE" ? "Moves people into" : "Adds people to"}
            hint="Leave all unticked to allow any unit."
            options={classifications}
            value={form.targetClassifications}
            onChange={(v) => set("targetClassifications", v)}
          />

          <label className="flex items-start justify-between gap-4 rounded-lg border p-3">
            <span>
              <span className="block text-sm font-medium">Needs approval</span>
              <span className="text-[13px] text-muted-foreground">
                Off means the transfer happens as soon as it is submitted.
              </span>
            </span>
            <Switch checked={form.requiresApproval} onCheckedChange={(v) => set("requiresApproval", v)} />
          </label>

          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-description`} className="text-sm font-medium">
              Description <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <Textarea
              id={`${id}-description`}
              value={form.description ?? ""}
              maxLength={300}
              rows={2}
              onChange={(e) => set("description", e.target.value || null)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button
            disabled={!valid || pending}
            onClick={async () => {
              setPending(true);
              setFailure(null);
              const input = { ...form, sourceClassifications: form.mode === "MOVE" ? form.sourceClassifications : [] };
              const result = await handle(
                () =>
                  type
                    ? changeTransferTypeAction(orgSlug, type.id, input)
                    : defineTransferTypeAction(orgSlug, input, key.current),
                type ? "Transfer type saved." : "Transfer type added.",
              );
              setPending(false);
              if (result.ok) onClose();
              else setFailure(result);
            }}
          >
            {pending ? <Spinner /> : null}
            {type ? "Save" : "Add type"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ClassificationChoice({
  legend,
  hint,
  options,
  value,
  onChange,
}: {
  legend: string;
  hint: string;
  options: Classification[];
  value: string[];
  onChange: (value: string[]) => void;
}) {
  return (
    <fieldset>
      <legend className="text-sm font-medium">{legend}</legend>
      <p className="mb-2 text-[13px] text-muted-foreground">{hint}</p>
      {options.length === 0 ? (
        <p className="text-[13px] text-muted-foreground">No kinds of unit to choose from yet.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {options.map((o) => {
            const checked = value.includes(o.value);
            return (
              <label
                key={o.value}
                className={cn(
                  "flex min-h-9 cursor-pointer items-center gap-2 rounded-full border px-3 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                  checked ? "border-primary bg-primary/5" : "hover:bg-muted/40",
                )}
              >
                <Checkbox
                  checked={checked}
                  onCheckedChange={(c) => onChange(c ? [...value, o.value] : value.filter((v) => v !== o.value))}
                />
                {o.label}
              </label>
            );
          })}
        </div>
      )}
    </fieldset>
  );
}
