"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import {
  createPerson,
  type CreatePersonState,
} from "@/app/o/[orgSlug]/(app)/people/new/actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

const initialState: CreatePersonState = { error: null };

export function CreatePersonForm({
  orgSlug,
  fullName,
  idempotencyKey,
}: {
  orgSlug: string;
  fullName: string;
  idempotencyKey: string;
}) {
  const [state, action] = useActionState(createPerson.bind(null, orgSlug), initialState);

  return (
    <form action={action} className="flex max-w-md flex-col gap-5">
      {state.error ? (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      ) : null}
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="fullName">Full name</FieldLabel>
          <Input
            id="fullName"
            name="fullName"
            autoComplete="name"
            required
            maxLength={200}
            defaultValue={fullName}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="phone">Phone</FieldLabel>
          <Input
            id="phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            maxLength={50}
          />
        </Field>
      </FieldGroup>
      <p className="text-sm text-muted-foreground">
        This records the person only. Membership is a separate step.
      </p>
      <SubmitButton />
    </form>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? "Saving…" : "Save person"}
    </Button>
  );
}
