"use client";

import { MailCheckIcon, TriangleAlertIcon } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";

import { CopyField } from "@/components/patterns/copy-field";
import { FormError, Notice } from "@/components/patterns/form-error";
import { handleFailure, newIdempotencyKey } from "@/components/patterns/use-server-action";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { PersonPicker } from "@/features/people/components/person-picker";
import type { PersonHit } from "@/features/people/use-people-search";
import type { ActionFailure } from "@/lib/action-result";
import { formatDateTime } from "@/lib/format";

import { inviteAction } from "../actions";
import type { Invitation } from "../schemas";

type Scope = { orgSlug: string; organizationId: string; sessionId: string };

/**
 * Copy-link invitation (lock v0.1 §9). The token is shown once, held only in
 * this component's memory, and never stored. Email is not verified; a linked
 * person is the administrator's assertion.
 */
export function InviteForm({ scope, canLinkPerson }: { scope: Scope; canLinkPerson: boolean }) {
  const [email, setEmail] = useState("");
  const [linkPerson, setLinkPerson] = useState(false);
  const [person, setPerson] = useState<PersonHit | null>(null);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<ActionFailure | null>(null);
  const [invitation, setInvitation] = useState<{ link: string; data: Invitation; person: string | null } | null>(null);
  const key = useRef(newIdempotencyKey());

  if (invitation) {
    return (
      <div className="flex flex-col gap-4" role="status">
        <Notice tone="success" title={`Invitation created for ${invitation.data.email}`} icon={<MailCheckIcon />}>
          Expires {formatDateTime(invitation.data.invitationExpiresAt)}.
          {invitation.person ? ` Linked to ${invitation.person}.` : ""}
        </Notice>
        <CopyField id="invitation-link" label="Invitation link" value={invitation.link} />
        <Notice tone="warning" title="Send this link yourself, to the right person" icon={<TriangleAlertIcon />}>
          <ul className="list-disc pl-4">
            <li>This link is shown only once. Copy it now; it cannot be shown again.</li>
            <li>The email address has not been verified. Anyone with the link can accept it.</li>
            {invitation.person ? (
              <li>The linked person is your assertion; the invitee is not checked against it.</li>
            ) : null}
            <li>Accepting gives access only. Grants are given separately on the account page.</li>
          </ul>
        </Notice>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link href={`/o/${scope.orgSlug}/admin/access/${invitation.data.accessId}`}>Open account</Link>
          </Button>
          <Button variant="outline" onClick={() => setInvitation(null)}>
            Invite someone else
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form
      className="flex flex-col gap-5"
      noValidate
      onSubmit={async (event) => {
        event.preventDefault();
        setPending(true);
        setFailure(null);
        const result = await inviteAction(
          scope.orgSlug,
          { email, personId: linkPerson && person ? person.id : null },
          key.current,
        ).catch(
          (): ActionFailure => ({
            ok: false,
            kind: "unavailable",
            code: null,
            correlationId: null,
            message: "The service is unavailable. Try again in a moment.",
          }),
        );
        setPending(false);
        if (!result.ok) {
          setFailure(result);
          handleFailure(result, () => undefined);
          return;
        }
        key.current = newIdempotencyKey();
        const link = new URL("/accept-invitation", window.location.origin);
        link.searchParams.set("token", result.data.invitationToken);
        link.searchParams.set("org", scope.orgSlug);
        setInvitation({ link: link.toString(), data: result.data, person: linkPerson ? (person?.fullName ?? null) : null });
        setEmail("");
        setPerson(null);
      }}
    >
      <Notice tone="info">
        Invitations are copy-link only in this pilot: no email is sent. You deliver the link.
      </Notice>
      {failure && failure.kind !== "input" ? (
        <FormError message={failure.message} correlationId={failure.correlationId} />
      ) : null}
      <FieldGroup>
        <Field data-invalid={Boolean(failure?.fieldErrors?.email) || undefined}>
          <FieldLabel htmlFor="invite-email">Email</FieldLabel>
          <Input
            id="invite-email"
            type="email"
            inputMode="email"
            autoComplete="off"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            maxLength={320}
            required
            aria-invalid={Boolean(failure?.fieldErrors?.email) || undefined}
          />
          {failure?.fieldErrors?.email ? <FieldError>{failure.fieldErrors.email}</FieldError> : null}
        </Field>
        {canLinkPerson ? (
          <Field orientation="horizontal">
            <Checkbox id="invite-link" checked={linkPerson} onCheckedChange={(v) => setLinkPerson(v === true)} />
            <FieldLabel htmlFor="invite-link">Link this account to a person record</FieldLabel>
          </Field>
        ) : null}
        {linkPerson ? (
          <div className="flex flex-col gap-2">
            <Notice tone="warning">
              Linking is your assertion that the invitee is this person. It is not verified.
            </Notice>
            <PersonPicker scope={scope} label="Person" selected={person} onSelect={setPerson} />
          </div>
        ) : null}
      </FieldGroup>
      <div>
        <Button type="submit" disabled={pending || !email.trim() || (linkPerson && !person)}>
          {pending ? <Spinner /> : null}
          Create invitation link
        </Button>
      </div>
    </form>
  );
}
