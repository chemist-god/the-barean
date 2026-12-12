"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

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
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import type { ActionFailure } from "@/lib/action-result";

import { createUnitAction, updateUnitAction } from "../actions";
import { unitInputSchema, type UnitInput } from "../schemas";

/** Create a unit (top level or under a parent), or rename / reclassify one. */
export function UnitFormDialog({
  orgSlug,
  trigger,
  mode,
  open: controlledOpen,
  onOpenChange,
}: {
  orgSlug: string;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  mode:
    | { kind: "create"; parent: { id: string; name: string } | null }
    | { kind: "edit"; unitId: string; name: string; classification: string };
}) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = controlledOpen ?? uncontrolledOpen;
  const setOpen = (next: boolean) => {
    if (controlledOpen === undefined) setUncontrolledOpen(next);
    onOpenChange?.(next);
  };
  const [failure, setFailure] = useState<ActionFailure | null>(null);
  const [key, setKey] = useState(newIdempotencyKey);
  const handle = useActionHandler();
  const form = useForm<UnitInput>({
    resolver: zodResolver(unitInputSchema),
    defaultValues:
      mode.kind === "edit"
        ? { name: mode.name, classification: mode.classification }
        : { name: "", classification: "" },
  });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async (values) => {
    setFailure(null);
    const result =
      mode.kind === "create"
        ? await handle(
            () => createUnitAction(orgSlug, { ...values, parentId: mode.parent?.id ?? null }, key),
            `${values.name} created.`,
          )
        : await handle(() => {
            const patch: { name?: string; classification?: string } = {};
            if (values.name !== mode.name) patch.name = values.name;
            if (values.classification !== mode.classification) patch.classification = values.classification;
            return updateUnitAction(orgSlug, mode.unitId, patch, key);
          }, "Unit updated.");
    if (result.ok) {
      setKey(newIdempotencyKey());
      setOpen(false);
      if (mode.kind === "create") form.reset();
    } else {
      setFailure(result);
    }
  });

  const title =
    mode.kind === "edit"
      ? "Rename or reclassify"
      : mode.parent
        ? `Add a sub-unit to ${mode.parent.name}`
        : "Create a unit";

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (isSubmitting) return;
        setOpen(next);
        if (!next) setFailure(null);
      }}
    >
      {trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
      <DialogContent>
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>
              Units are departments, groups and other parts of your organization.
            </DialogDescription>
          </DialogHeader>
          {failure && failure.kind !== "input" ? (
            <FormError message={failure.message} correlationId={failure.correlationId} />
          ) : null}
          <FieldGroup>
            <Field data-invalid={Boolean(errors.name) || undefined}>
              <FieldLabel htmlFor="unit-name">Name</FieldLabel>
              <Input id="unit-name" maxLength={200} aria-invalid={Boolean(errors.name) || undefined} {...form.register("name")} />
              {errors.name ? <FieldError>{errors.name.message}</FieldError> : null}
            </Field>
            <Field data-invalid={Boolean(errors.classification) || undefined}>
              <FieldLabel htmlFor="unit-classification">Classification</FieldLabel>
              <Input
                id="unit-classification"
                maxLength={80}
                placeholder="Department"
                aria-describedby="unit-classification-help"
                aria-invalid={Boolean(errors.classification) || undefined}
                {...form.register("classification")}
              />
              <FieldDescription id="unit-classification-help">
                A label such as Department, Ministry or House church.
              </FieldDescription>
              {errors.classification ? <FieldError>{errors.classification.message}</FieldError> : null}
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? <Spinner /> : null}
              {mode.kind === "edit" ? "Save" : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
