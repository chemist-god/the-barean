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

/** Soft fill only. The shared input keeps its border for the rest of the app. */
const fieldSurface =
  "border-0 bg-white/85 shadow-none ring-0 outline-none focus-visible:border-0 focus-visible:ring-2 focus-visible:ring-ring/25 focus-visible:outline-none! dark:bg-white/10";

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
            className={fieldSurface}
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
      <InputGroup
        className={`${fieldSurface} h-10 overflow-hidden has-[[data-slot=input-group-control]:focus-visible]:border-0 has-[[data-slot=input-group-control]:focus-visible]:ring-2 has-[[data-slot=input-group-control]:focus-visible]:ring-ring/25`}
      >
        <InputGroupInput
          id="password"
          name="password"
          type={visible ? "text" : "password"}
          autoComplete="current-password"
          required
          maxLength={1024}
          aria-invalid={invalid || undefined}
          className="rounded-none border-0 focus-visible:ring-0 focus-visible:outline-none!"
        />
        <InputGroupAddon align="inline-end" className="h-10 py-0">
          <InputGroupButton
            size="icon-sm"
            className="rounded-full border-0 focus-visible:ring-0 focus-visible:outline-none!"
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
