"use client";

import { BanIcon, KeyRoundIcon, LinkIcon, PlayIcon, UnlinkIcon, XIcon } from "lucide-react";
import { useRef, useState } from "react";

import { ConfirmDialog } from "@/components/patterns/confirm-dialog";
import { FormError, Notice } from "@/components/patterns/form-error";
import { ScopeChip } from "@/components/patterns/misc";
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
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { PersonPicker } from "@/features/people/components/person-picker";
import type { PersonHit } from "@/features/people/use-people-search";
import type { ActionFailure } from "@/lib/action-result";
import { actionLabel, CATALOGUE_ACTIONS, UNIT_ONLY_ACTIONS } from "@/lib/format";

import { grantAction, linkPersonAction, revokeGrantAction, setAccessStatusAction } from "../actions";

type Scope = { orgSlug: string; organizationId: string; sessionId: string };

export type GrantView = {
  id: string;
  action: string;
  unitId: string | null;
  unitName: string | null;
  source: "DIRECT" | "RESPONSIBILITY";
  granted: string;
};

export function GrantList({
  scope,
  accessId,
  grants,
  canRevoke,
}: {
  scope: Scope;
  accessId: string;
  grants: GrantView[];
  canRevoke: boolean;
}) {
  const handle = useActionHandler();
  const keys = useRef(new Map<string, string>());
  const keyFor = (id: string) => {
    if (!keys.current.has(id)) keys.current.set(id, newIdempotencyKey());
    return keys.current.get(id)!;
  };
  if (grants.length === 0) return <p className="text-sm text-muted-foreground">None.</p>;
  return (
    <ul className="flex flex-col divide-y">
      {grants.map((grant) => (
        <li key={grant.id} className="flex flex-col gap-2 py-2.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 flex-col gap-1">
            <span className="text-sm font-medium">{actionLabel(grant.action)}</span>
            <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <ScopeChip unitId={grant.unitId} unitName={grant.unitName} />
              <code className="font-mono">{grant.action}</code>
              <span>granted {grant.granted}</span>
            </span>
          </div>
          {grant.source === "DIRECT" && canRevoke ? (
            <ConfirmDialog
              trigger={
                <Button size="sm" variant="destructive-outline">
                  <XIcon aria-hidden /> Revoke
                </Button>
              }
              title="Revoke this grant?"
              description={
                <p>
                  <strong>{actionLabel(grant.action)}</strong> ·{" "}
                  {grant.unitId ? `unit ${grant.unitName ?? ""}` : "organization-wide"}
                </p>
              }
              consequences="The account loses this action immediately."
              confirmLabel="Revoke grant"
              destructive
              onConfirm={() =>
                handle(() => revokeGrantAction(scope.orgSlug, accessId, grant.id, keyFor(grant.id)), "Grant revoked.")
              }
            />
          ) : null}
        </li>
      ))}
    </ul>
  );
}

export function GrantDialog({
  scope,
  accessId,
  units,
}: {
  scope: Scope;
  accessId: string;
  units: { id: string; label: string }[] | null;
}) {
  const [open, setOpen] = useState(false);
  const [action, setAction] = useState("");
  const [scopeKind, setScopeKind] = useState<"org" | "unit">("org");
  const [unitId, setUnitId] = useState("");
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<ActionFailure | null>(null);
  const key = useRef(newIdempotencyKey());
  const handle = useActionHandler();
  const needsUnit = UNIT_ONLY_ACTIONS.has(action);
  const effectiveScope = needsUnit ? "unit" : scopeKind;

  return (
    <Dialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
      <DialogTrigger asChild>
        <Button>
          <KeyRoundIcon aria-hidden /> Grant an action
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Grant an action</DialogTitle>
          <DialogDescription>
            You can only grant actions you hold yourself, within your own scope.
          </DialogDescription>
        </DialogHeader>
        {failure ? <FormError message={failure.message} correlationId={failure.correlationId} /> : null}
        <Field>
          <FieldLabel htmlFor="grant-action">Action</FieldLabel>
          <Select value={action} onValueChange={setAction}>
            <SelectTrigger id="grant-action" className="w-full">
              <SelectValue placeholder="Choose an action" />
            </SelectTrigger>
            <SelectContent>
              {CATALOGUE_ACTIONS.map((item) => (
                <SelectItem key={item} value={item}>
                  {actionLabel(item)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel id="grant-scope-label">Scope</FieldLabel>
          <RadioGroup
            aria-labelledby="grant-scope-label"
            value={effectiveScope}
            onValueChange={(value) => setScopeKind(value === "unit" ? "unit" : "org")}
            className="flex flex-col gap-2"
          >
            <label className="flex items-center gap-2 text-sm">
              <RadioGroupItem value="org" disabled={needsUnit} /> Organization-wide
            </label>
            <label className="flex items-center gap-2 text-sm">
              <RadioGroupItem value="unit" disabled={!units} /> One unit
            </label>
          </RadioGroup>
          {needsUnit ? <FieldDescription>This action always applies to one unit.</FieldDescription> : null}
        </Field>
        {effectiveScope === "unit" ? (
          units ? (
            <Field>
              <FieldLabel htmlFor="grant-unit">Unit</FieldLabel>
              <Select value={unitId} onValueChange={setUnitId}>
                <SelectTrigger id="grant-unit" className="w-full">
                  <SelectValue placeholder="Choose a unit" />
                </SelectTrigger>
                <SelectContent>
                  {units.map((unit) => (
                    <SelectItem key={unit.id} value={unit.id}>
                      {unit.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          ) : (
            <Notice tone="neutral">Your access does not include reading units.</Notice>
          )
        ) : null}
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
            Cancel
          </Button>
          <Button
            disabled={pending || !action || (effectiveScope === "unit" && !unitId)}
            onClick={async () => {
              setPending(true);
              setFailure(null);
              const result = await handle(
                () =>
                  grantAction(
                    scope.orgSlug,
                    accessId,
                    { action, unitId: effectiveScope === "unit" ? unitId : null },
                    key.current,
                  ),
                "Granted.",
              );
              setPending(false);
              if (result.ok) {
                key.current = newIdempotencyKey();
                setAction("");
                setUnitId("");
                setOpen(false);
              } else setFailure(result);
            }}
          >
            {pending ? <Spinner /> : null}
            Grant
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function StatusActions({
  scope,
  accessId,
  email,
  status,
}: {
  scope: Scope;
  accessId: string;
  email: string;
  status: "INVITED" | "ACTIVE" | "DISABLED";
}) {
  const handle = useActionHandler();
  const key = useRef(newIdempotencyKey());
  if (status === "DISABLED") {
    return (
      <ConfirmDialog
        trigger={
          <Button variant="outline">
            <PlayIcon aria-hidden /> Enable
          </Button>
        }
        title={`Enable ${email}?`}
        description={<p>The account can sign in to this organization again with its existing grants.</p>}
        confirmLabel="Enable"
        onConfirm={() => handle(() => setAccessStatusAction(scope.orgSlug, accessId, "enable", key.current), "Enabled.")}
      />
    );
  }
  return (
    <ConfirmDialog
      trigger={
        <Button variant="destructive-outline">
          <BanIcon aria-hidden /> Disable
        </Button>
      }
      title={`Disable ${email}?`}
      description={<p>The account can no longer sign in to this organization.</p>}
      consequences="Its open sessions end and its grants stop working until it is enabled again."
      confirmLabel="Disable access"
      destructive
      onConfirm={() => handle(() => setAccessStatusAction(scope.orgSlug, accessId, "disable", key.current), "Disabled.")}
    />
  );
}

export function LinkPersonActions({
  scope,
  accessId,
  linkedName,
  linked,
  canSearch,
}: {
  scope: Scope;
  accessId: string;
  linkedName: string | null;
  linked: boolean;
  canSearch: boolean;
}) {
  const handle = useActionHandler();
  const unlinkKey = useRef(newIdempotencyKey());
  const [open, setOpen] = useState(false);
  const [person, setPerson] = useState<PersonHit | null>(null);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<ActionFailure | null>(null);
  const linkKey = useRef(newIdempotencyKey());

  return (
    <div className="flex flex-wrap gap-2">
      {canSearch ? (
        <Dialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm">
              <LinkIcon aria-hidden /> {linked ? "Change person" : "Link a person"}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Link this account to a person</DialogTitle>
              <DialogDescription>
                Responsibilities held by that person then give this account their unit access.
              </DialogDescription>
            </DialogHeader>
            <Notice tone="warning">
              This is your assertion that the account belongs to this person. The platform does not
              verify it.
            </Notice>
            {failure ? <FormError message={failure.message} correlationId={failure.correlationId} /> : null}
            <PersonPicker scope={scope} label="Person" selected={person} onSelect={setPerson} />
            <DialogFooter>
              <Button variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
                Cancel
              </Button>
              <Button
                disabled={!person || pending}
                onClick={async () => {
                  if (!person) return;
                  setPending(true);
                  setFailure(null);
                  const result = await handle(
                    () => linkPersonAction(scope.orgSlug, accessId, person.id, linkKey.current),
                    `Linked to ${person.fullName}.`,
                  );
                  setPending(false);
                  if (result.ok) {
                    linkKey.current = newIdempotencyKey();
                    setOpen(false);
                  } else setFailure(result);
                }}
              >
                {pending ? <Spinner /> : null}
                Link person
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}
      {linked ? (
        <ConfirmDialog
          trigger={
            <Button variant="ghost" size="sm">
              <UnlinkIcon aria-hidden /> Unlink
            </Button>
          }
          title="Unlink the person?"
          description={<p>The account stays; it is no longer linked to {linkedName ?? "this person"}.</p>}
          consequences="Access derived from that person's responsibilities stops for this account."
          confirmLabel="Unlink"
          destructive
          onConfirm={() => handle(() => linkPersonAction(scope.orgSlug, accessId, null, unlinkKey.current), "Unlinked.")}
        />
      ) : null}
    </div>
  );
}
