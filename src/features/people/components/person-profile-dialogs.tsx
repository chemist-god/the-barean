"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { PencilIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { Controller, useForm, useWatch, type FieldValues, type Path, type UseFormReturn } from "react-hook-form";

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
import { NativeSelect } from "@/components/ui/native-select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Spinner } from "@/components/ui/spinner";
import type { ActionFailure, ActionResult } from "@/lib/action-result";
import { countryOptions } from "@/lib/countries";
import { cn } from "@/lib/utils";

import { updatePersonAction, updatePersonDetailsAction } from "../actions";
import {
  changedFields,
  contactFormValues,
  contactInputSchema,
  detailsFormValues,
  detailsInputSchema,
  EARLIEST_BIRTH_DATE,
  fullNameFromParts,
  identityFormValues,
  identityInputSchema,
  todayUtc,
  type ContactInput,
  type DetailsInput,
  type IdentityInput,
  type Person,
  type PersonDetails,
  type PersonDetailsPatch,
  type PersonPatch,
} from "../schemas";

/**
 * Edits one section of a person's profile at a time (MP-1). Each dialog
 * sends only the fields that changed, so two officers editing different
 * sections never overwrite each other.
 */

export function EditIdentityDialog({ orgSlug, person }: { orgSlug: string; person: Person }) {
  const defaults = identityFormValues(person);
  const form = useForm<IdentityInput>({ resolver: zodResolver(identityInputSchema), defaultValues: defaults });
  const [fullName, givenName, middleNames, familyName] = useWatch({
    control: form.control,
    name: ["fullName", "givenName", "middleNames", "familyName"],
  });
  const suggested = fullNameFromParts({ givenName, middleNames, familyName });
  const { errors } = form.formState;

  return (
    <SectionEditDialog
      title="Edit name and identity"
      description="The full name is what appears everywhere. Name parts are optional."
      form={form}
      defaults={defaults}
      save={(values, key) => {
        const patch = changedFields(
          {
            fullName: person.fullName,
            givenName: person.givenName,
            middleNames: person.middleNames,
            familyName: person.familyName,
            gender: person.gender,
          },
          values,
        ) as PersonPatch;
        return Object.keys(patch).length === 0 ? null : updatePersonAction(orgSlug, person.id, patch, key);
      }}
      success="Name and identity saved."
    >
      <TextField form={form} name="fullName" label="Full name" maxLength={200} required />
      {suggested && suggested !== fullName.trim() ? (
        <div className="-mt-2 flex flex-wrap items-center gap-2 rounded-lg bg-muted px-3 py-2 text-sm">
          <span className="text-muted-foreground">From the name parts:</span>
          <span className="font-medium">{suggested}</span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="ml-auto"
            onClick={() => form.setValue("fullName", suggested, { shouldDirty: true, shouldValidate: true })}
          >
            Use as full name
          </Button>
        </div>
      ) : null}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <TextField form={form} name="givenName" label="First name" maxLength={100} />
        <TextField form={form} name="middleNames" label="Middle name(s)" maxLength={100} />
        <TextField form={form} name="familyName" label="Last name" maxLength={100} />
      </div>
      <Field data-invalid={Boolean(errors.gender) || undefined}>
        <FieldLabel id="person-gender-label">Gender</FieldLabel>
        <Controller
          control={form.control}
          name="gender"
          render={({ field }) => (
            <RadioGroup
              aria-labelledby="person-gender-label"
              value={field.value}
              onValueChange={field.onChange}
              className="flex flex-wrap gap-x-5 gap-y-2"
            >
              {[
                { value: "FEMALE", label: "Female" },
                { value: "MALE", label: "Male" },
                { value: "", label: "Not recorded" },
              ].map((option) => (
                <label key={option.label} className="flex min-h-9 items-center gap-2 text-sm">
                  <RadioGroupItem value={option.value} /> {option.label}
                </label>
              ))}
            </RadioGroup>
          )}
        />
      </Field>
    </SectionEditDialog>
  );
}

export function EditContactDialog({ orgSlug, person }: { orgSlug: string; person: Person }) {
  const defaults = contactFormValues(person);
  const form = useForm<ContactInput>({ resolver: zodResolver(contactInputSchema), defaultValues: defaults });
  return (
    <SectionEditDialog
      title="Edit contact"
      description="Used by the membership and follow-up teams to reach this person."
      form={form}
      defaults={defaults}
      save={(values, key) => {
        const patch = changedFields(
          { phone: person.phone, alternatePhone: person.alternatePhone, email: person.email },
          values,
        ) as PersonPatch;
        return Object.keys(patch).length === 0 ? null : updatePersonAction(orgSlug, person.id, patch, key);
      }}
      success="Contact saved."
    >
      <TextField form={form} name="phone" label="Phone" type="tel" inputMode="tel" maxLength={50} placeholder="024 000 0000" />
      <TextField
        form={form}
        name="alternatePhone"
        label="Alternate phone"
        type="tel"
        inputMode="tel"
        maxLength={50}
        description="A second number, such as WhatsApp or a relative's phone."
      />
      <TextField
        form={form}
        name="email"
        label="Email"
        type="email"
        inputMode="email"
        maxLength={254}
        placeholder="name@example.com"
      />
    </SectionEditDialog>
  );
}

export function EditDetailsDialog({
  orgSlug,
  personId,
  details,
}: {
  orgSlug: string;
  personId: string;
  details: PersonDetails;
}) {
  const today = todayUtc();
  const defaults = detailsFormValues(details);
  const schema = useMemo(() => detailsInputSchema(today), [today]);
  const form = useForm<DetailsInput>({ resolver: zodResolver(schema), defaultValues: defaults });
  const countries = useMemo(() => countryOptions(), []);
  const { errors } = form.formState;

  return (
    <SectionEditDialog
      title="Edit personal details"
      description="Visible only to people granted personal details."
      form={form}
      defaults={defaults}
      save={(values, key) => {
        const patch = changedFields(
          { dateOfBirth: details.dateOfBirth, birthPlace: details.birthPlace, nationality: details.nationality },
          values,
        ) as PersonDetailsPatch;
        return Object.keys(patch).length === 0 ? null : updatePersonDetailsAction(orgSlug, personId, patch, key);
      }}
      success="Personal details saved."
    >
      <TextField
        form={form}
        name="dateOfBirth"
        label="Date of birth"
        type="date"
        min={EARLIEST_BIRTH_DATE}
        max={today}
        className="w-full sm:w-56"
      />
      <TextField
        form={form}
        name="birthPlace"
        label="Place of birth"
        maxLength={120}
        placeholder="Town or city, e.g. Kumasi"
        description="Where they were born, not where they live now."
      />
      <Field data-invalid={Boolean(errors.nationality) || undefined}>
        <FieldLabel htmlFor="person-nationality">Nationality</FieldLabel>
        {/* Native select: a long list is easier to scroll and search on phones. */}
        <NativeSelect
          id="person-nationality"
          aria-invalid={Boolean(errors.nationality) || undefined}
          {...form.register("nationality")}
        >
          <option value="">Not recorded</option>
          {countries.map((country) => (
            <option key={country.code} value={country.code}>
              {country.name}
            </option>
          ))}
        </NativeSelect>
        {errors.nationality ? <FieldError>{errors.nationality.message}</FieldError> : null}
      </Field>
    </SectionEditDialog>
  );
}

/** The shared dialog: Edit trigger, form shell, failure display, save and cancel. */
export function SectionEditDialog<T extends FieldValues>({
  title,
  description,
  form,
  defaults,
  save,
  success,
  onOpen,
  children,
}: {
  title: string;
  description: string;
  form: UseFormReturn<T>;
  defaults: T;
  /** Resets state kept outside the form each time the dialog opens. */
  onOpen?: () => void;
  /** Returns null when nothing changed: the dialog just closes. */
  save: (values: T, key: string) => Promise<ActionResult<unknown>> | null;
  success: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [failure, setFailure] = useState<ActionFailure | null>(null);
  // One key per intent: a double submit or a retry of the same save replays safely.
  const [key, setKey] = useState(newIdempotencyKey);
  const handle = useActionHandler();
  const { isSubmitting } = form.formState;

  const submit = form.handleSubmit(async (values) => {
    setFailure(null);
    const pending = save(values, key);
    if (!pending) {
      setOpen(false);
      return;
    }
    const result = await handle(() => pending, success);
    if (result.ok) {
      setKey(newIdempotencyKey());
      setOpen(false);
      return;
    }
    setFailure(result);
    for (const [field, message] of Object.entries(result.fieldErrors ?? {})) {
      if (field in defaults) form.setError(field as Path<T>, { message });
    }
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (isSubmitting) return;
        setOpen(next);
        if (next) {
          form.reset(defaults);
          onOpen?.();
        } else setFailure(null);
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" size="sm" variant="outline">
          <PencilIcon aria-hidden /> Edit
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          {failure && failure.kind !== "input" ? (
            <FormError message={failure.message} correlationId={failure.correlationId} />
          ) : null}
          <FieldGroup>{children}</FieldGroup>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? <Spinner /> : null}
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function TextField<T extends FieldValues>({
  form,
  name,
  label,
  description,
  required,
  className,
  ...input
}: {
  form: UseFormReturn<T>;
  name: Path<T>;
  label: string;
  description?: string;
  required?: boolean;
} & Omit<React.ComponentProps<typeof Input>, "name" | "form">) {
  const error = form.formState.errors[name];
  const id = `person-${name}`;
  const message = typeof error?.message === "string" ? error.message : null;
  return (
    <Field data-invalid={Boolean(error) || undefined}>
      <FieldLabel htmlFor={id}>
        {label}
        {required ? null : <span className="font-normal text-muted-foreground"> (optional)</span>}
      </FieldLabel>
      <Input
        id={id}
        // Other people's records: never offer the officer's own saved details.
        autoComplete="off"
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={description ? `${id}-help` : undefined}
        className={cn(className)}
        {...input}
        {...form.register(name)}
      />
      {description ? <FieldDescription id={`${id}-help`}>{description}</FieldDescription> : null}
      {message ? <FieldError>{message}</FieldError> : null}
    </Field>
  );
}
