"use client";

import { CircleCheckIcon, ShieldCheckIcon } from "lucide-react";
import { useRef, useState } from "react";

import { FormError, Notice } from "@/components/patterns/form-error";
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
import { Field, FieldLabel } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Spinner } from "@/components/ui/spinner";
import type { ActionFailure } from "@/lib/action-result";
import { actionLabel } from "@/lib/format";

import { applyPresetAction } from "../actions";
import type { Preset, PresetResult } from "../schemas";

/**
 * Apply a role preset: choose, review the grants that will be created,
 * confirm. All-or-nothing on the API; the result lists granted and skipped.
 */
export function ApplyPresetDialog({
  orgSlug,
  accessId,
  email,
  presets,
  toCreate,
}: {
  orgSlug: string;
  accessId: string;
  email: string;
  presets: Preset[];
  /** Per preset key: actions this account does not hold yet. */
  toCreate: Record<string, string[]>;
}) {
  const [open, setOpen] = useState(false);
  const [key, setKey] = useState(presets[0]?.key ?? "");
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<ActionFailure | null>(null);
  const [outcome, setOutcome] = useState<PresetResult | null>(null);
  const idem = useRef(newIdempotencyKey());
  const handle = useActionHandler();
  const preset = presets.find((p) => p.key === key) ?? null;
  const pendingGrants = preset ? (toCreate[preset.key] ?? preset.actions) : [];

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        setOpen(next);
        if (!next) {
          setFailure(null);
          setOutcome(null);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline">
          <ShieldCheckIcon aria-hidden /> Apply role preset
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Apply a role preset to {email}</DialogTitle>
          <DialogDescription>
            This creates ordinary organization-wide grants. No role is stored; each grant can be revoked on its own.
          </DialogDescription>
        </DialogHeader>
        {outcome ? (
          <div className="flex flex-col gap-3" role="status">
            <Notice tone="success" icon={<CircleCheckIcon />} title={`${outcome.grantedCount} grants created`}>
              {outcome.skippedCount > 0
                ? `${outcome.skippedCount} were already held and were skipped.`
                : "Nothing was skipped."}
            </Notice>
            {outcome.grantedActions.length > 0 ? (
              <ul className="list-disc pl-5 text-sm">
                {outcome.grantedActions.map((action) => (
                  <li key={action}>{actionLabel(action)}</li>
                ))}
              </ul>
            ) : null}
            <DialogFooter>
              <Button onClick={() => setOpen(false)}>Done</Button>
            </DialogFooter>
          </div>
        ) : (
          <>
            {failure ? (
              <FormError
                message={
                  failure.code === "CANNOT_DELEGATE_UNHELD_ACTION"
                    ? `You don't hold every action in ${preset?.label ?? "this preset"}, so it can't be delegated. Nothing was granted.`
                    : failure.message
                }
                correlationId={failure.correlationId}
              />
            ) : null}
            <Field>
              <FieldLabel id="preset-label">Preset</FieldLabel>
              <RadioGroup aria-labelledby="preset-label" value={key} onValueChange={setKey} className="flex flex-col gap-2">
                {presets.map((p) => (
                  <label key={p.key} className="flex items-start gap-2 rounded-lg border p-3 text-sm">
                    <RadioGroupItem value={p.key} className="mt-0.5" />
                    <span>
                      <span className="font-medium">{p.label}</span>
                      <span className="block text-muted-foreground">{p.description}</span>
                    </span>
                  </label>
                ))}
              </RadioGroup>
            </Field>
            {preset ? (
              <div className="flex flex-col gap-1.5 text-sm">
                <p className="font-medium">
                  {pendingGrants.length === 0
                    ? "This account already holds every action in this preset."
                    : `${pendingGrants.length} grants will be created (organization-wide):`}
                </p>
                {pendingGrants.length > 0 ? (
                  <ul className="list-disc pl-5 text-muted-foreground">
                    {pendingGrants.map((action) => (
                      <li key={action}>{actionLabel(action)}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}
            <DialogFooter>
              <Button variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
                Cancel
              </Button>
              <Button
                disabled={!preset || pending || pendingGrants.length === 0}
                onClick={async () => {
                  if (!preset) return;
                  setPending(true);
                  setFailure(null);
                  const result = await handle(() => applyPresetAction(orgSlug, accessId, preset.key, idem.current));
                  setPending(false);
                  if (result.ok) {
                    idem.current = newIdempotencyKey();
                    setOutcome(result.data);
                  } else setFailure(result);
                }}
              >
                {pending ? <Spinner /> : null}
                Apply preset
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
