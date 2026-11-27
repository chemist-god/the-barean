"use client";

import { CircleCheckIcon, TriangleAlertIcon } from "lucide-react";
import { useActionState } from "react";

import { FormError, Notice } from "@/components/patterns/form-error";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";

import { acceptInvitation, type AcceptState } from "../actions";

const initial: AcceptState = { error: null, fieldErrors: {}, accepted: false };

export function AcceptInvitationForm({
  token,
  loginHref,
}: {
  token: string;
  loginHref: string;
}) {
  const [state, action, pending] = useActionState(acceptInvitation, initial);

  if (state.accepted) {
    return (
      <div className="flex flex-col gap-4" role="status">
        <Notice tone="success" title="Invitation accepted" icon={<CircleCheckIcon />}>
          This did not sign you in. Sign in with your email and the password you just set.
        </Notice>
        <Button asChild>
          <a href={loginHref}>Go to sign in</a>
        </Button>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <Notice tone="warning" title="Check where this link came from" icon={<TriangleAlertIcon />}>
        Accept only if a person you trust sent it to you. The email address on the invitation
        has not been verified.
      </Notice>
      {state.error ? <FormError message={state.error} /> : null}
      <input type="hidden" name="token" value={token} />
      <FieldGroup>
        <Field data-invalid={Boolean(state.fieldErrors.password) || undefined}>
          <FieldLabel htmlFor="password">Password</FieldLabel>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={12}
            maxLength={1024}
            aria-invalid={Boolean(state.fieldErrors.password) || undefined}
            aria-describedby="password-help"
          />
          <FieldDescription id="password-help">
            At least 12 characters. If you already have an account, use its current password.
          </FieldDescription>
          {state.fieldErrors.password ? <FieldError>{state.fieldErrors.password}</FieldError> : null}
        </Field>
        <Field data-invalid={Boolean(state.fieldErrors.confirm) || undefined}>
          <FieldLabel htmlFor="confirm">Confirm password</FieldLabel>
          <Input
            id="confirm"
            name="confirm"
            type="password"
            autoComplete="new-password"
            required
            maxLength={1024}
            aria-invalid={Boolean(state.fieldErrors.confirm) || undefined}
          />
          {state.fieldErrors.confirm ? <FieldError>{state.fieldErrors.confirm}</FieldError> : null}
        </Field>
      </FieldGroup>
      <Button type="submit" disabled={pending}>
        {pending ? <Spinner /> : null}
        Accept invitation
      </Button>
    </form>
  );
}
