"use client";

import { EyeIcon, EyeOffIcon } from "lucide-react";
import { useActionState, useState } from "react";

import { FormError } from "@/components/patterns/form-error";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";

import { signIn, type SignInState } from "../actions";

export function SignInForm({ slug, returnTo }: { slug: string; returnTo: string | null }) {
  const [state, action, pending] = useActionState<SignInState, FormData>(signIn, {
    error: null,
    email: "",
  });
  const invalid = Boolean(state.error);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="slug" value={slug} />
      {returnTo ? <input type="hidden" name="returnTo" value={returnTo} /> : null}
      {state.error ? <FormError message={state.error} /> : null}
      <FieldGroup>
        <Field data-invalid={invalid || undefined}>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            inputMode="email"
            required
            maxLength={320}
            defaultValue={state.email}
            aria-invalid={invalid || undefined}
          />
        </Field>
        <PasswordField invalid={invalid} />
      </FieldGroup>
      <Button type="submit" className="rounded-full" disabled={pending}>
        {pending ? <Spinner /> : null}
        Sign in
      </Button>
    </form>
  );
}

function PasswordField({ invalid }: { invalid: boolean }) {
  const [visible, setVisible] = useState(false);

  return (
    <Field data-invalid={invalid || undefined}>
      <FieldLabel htmlFor="password">Password</FieldLabel>
      <InputGroup className="h-10">
        <InputGroupInput
          id="password"
          name="password"
          type={visible ? "text" : "password"}
          autoComplete="current-password"
          required
          maxLength={1024}
          aria-invalid={invalid || undefined}
        />
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            size="icon-sm"
            aria-label={visible ? "Hide password" : "Show password"}
            aria-pressed={visible}
            onClick={() => setVisible((current) => !current)}
          >
            {visible ? <EyeOffIcon aria-hidden /> : <EyeIcon aria-hidden />}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </Field>
  );
}
