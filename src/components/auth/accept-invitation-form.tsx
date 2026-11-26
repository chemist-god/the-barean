"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import {
  acceptInvitation,
  type AcceptState,
} from "@/app/accept-invitation/actions";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

const initialState: AcceptState = { error: null, accepted: false };

export function AcceptInvitationForm({ token }: { token: string }) {
  const [state, action] = useActionState(acceptInvitation, initialState);

  if (state.accepted) {
    return (
      <div className="flex flex-col gap-4">
        <Alert>
          <AlertTitle>Invitation accepted</AlertTitle>
          <AlertDescription>Sign in to continue. This did not start a session.</AlertDescription>
        </Alert>
        <Button asChild>
          <Link href="/login">Sign in</Link>
        </Button>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-5">
      <Alert>
        <AlertTitle>Email is not verified</AlertTitle>
        <AlertDescription>
          Accept this only if you received the link from a person you trust. The
          address on the invitation has not been confirmed.
        </AlertDescription>
      </Alert>
      {state.error ? (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      ) : null}
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="password">Password</FieldLabel>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={1}
            maxLength={1024}
          />
          <FieldDescription>
            New account: choose at least 12 characters. Existing account: enter
            its current password.
          </FieldDescription>
        </Field>
      </FieldGroup>
      <input type="hidden" name="token" value={token} />
      <SubmitButton />
    </form>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? "Accepting…" : "Accept invitation"}
    </Button>
  );
}
