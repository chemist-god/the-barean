"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRightIcon, CircleCheckIcon, SearchIcon, TriangleAlertIcon, UserIcon } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";

import { FormError, Notice } from "@/components/patterns/form-error";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { registerMembershipAction } from "@/features/membership/actions";
import type { ActionFailure } from "@/lib/action-result";
import { normalizeSearch } from "@/lib/tenant-key";
import { handleFailure, newIdempotencyKey } from "@/components/patterns/use-server-action";

import { registerPersonAction } from "../actions";
import { createPersonInputSchema, type CreatePersonInput, type Person } from "../schemas";
import { usePeopleSearch } from "../use-people-search";

type Scope = { orgSlug: string; organizationId: string; sessionId: string };

type Outcome = {
  person: Person;
  membership: "skipped" | "registered" | { failed: ActionFailure };
};

/**
 * Search before create (lock v0.1 §8): look for the person first, then
 * record name + optional phone, then optionally register a membership as an
 * explicit second call. Partial success is reported, never hidden.
 */
export function AddPersonFlow({
  scope,
  canRegisterMembership,
}: {
  scope: Scope;
  canRegisterMembership: boolean;
}) {
  const [step, setStep] = useState<"search" | "details" | "done">("search");
  const [searchText, setSearchText] = useState("");
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const search = usePeopleSearch(scope, searchText, step === "search");
  const searched = normalizeSearch(searchText) !== null && search.isSuccess;

  if (step === "done" && outcome) {
    return <Result scope={scope} outcome={outcome} />;
  }

  if (step === "search") {
    return (
      <div className="flex flex-col gap-5">
        <ol className="flex gap-2 text-xs font-medium text-muted-foreground" aria-label="Steps">
          <li className="rounded-full bg-primary px-2.5 py-1 text-primary-foreground" aria-current="step">1 Search</li>
          <li className="rounded-full bg-muted px-2.5 py-1">2 Details</li>
        </ol>
        <Field>
          <FieldLabel htmlFor="person-search">Full name</FieldLabel>
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              id="person-search"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="Start typing a name"
              className="pl-9"
              autoComplete="off"
              maxLength={100}
              aria-describedby="person-search-help"
            />
          </div>
          <FieldDescription id="person-search-help">
            Check whether this person is already recorded before adding them.
          </FieldDescription>
        </Field>

        <div aria-live="polite" className="flex flex-col gap-2">
          {search.isFetching ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Spinner /> Searching…
            </p>
          ) : null}
          {search.error ? (
            <FormError
              message={
                search.error.kind === "forbidden"
                  ? "You can't search people, so we can't check for an existing record."
                  : "Search is unavailable right now."
              }
              correlationId={search.error.correlationId}
            />
          ) : null}
          {searched && search.data ? (
            search.data.items.length > 0 ? (
              <div className="flex flex-col gap-2">
                <p className="text-sm font-medium">Is it one of these people?</p>
                <ul className="flex flex-col divide-y rounded-lg border">
                  {search.data.items.map((person) => (
                    <li key={person.id}>
                      <Link
                        href={`/o/${scope.orgSlug}/people/${person.id}`}
                        className="flex items-center gap-3 px-3 py-2.5 hover:bg-accent"
                      >
                        <UserIcon className="size-4 text-muted-foreground" aria-hidden />
                        <span className="flex-1 font-medium">{person.fullName}</span>
                        <span className="text-sm text-muted-foreground">{person.phone ?? "No phone"}</span>
                        <ArrowRightIcon className="size-4 text-muted-foreground" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
                {search.data.more ? (
                  <p className="text-xs text-muted-foreground">More people match. Type more of the name.</p>
                ) : null}
              </div>
            ) : (
              <Notice tone="neutral">No one with a similar name is recorded.</Notice>
            )
          ) : null}
        </div>

        <div className="flex flex-wrap gap-2">
          <Button type="button" disabled={!searched} onClick={() => setStep("details")}>
            {search.data && search.data.items.length > 0 ? "None of these, continue" : "Continue"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <DetailsStep
      scope={scope}
      initialName={searchText.trim()}
      canRegisterMembership={canRegisterMembership}
      onBack={() => setStep("search")}
      onDone={(result) => {
        setOutcome(result);
        setStep("done");
      }}
    />
  );
}

function DetailsStep({
  scope,
  initialName,
  canRegisterMembership,
  onBack,
  onDone,
}: {
  scope: Scope;
  initialName: string;
  canRegisterMembership: boolean;
  onBack: () => void;
  onDone: (outcome: Outcome) => void;
}) {
  const [withMembership, setWithMembership] = useState(false);
  const [failure, setFailure] = useState<ActionFailure | null>(null);
  // One key per intent: a double submit or retry of the same person replays safely.
  const personKey = useRef(newIdempotencyKey());
  const membershipKey = useRef(newIdempotencyKey());
  const form = useForm<CreatePersonInput>({
    resolver: zodResolver(createPersonInputSchema),
    defaultValues: { fullName: initialName, phone: "" },
  });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async (values) => {
    setFailure(null);
    const person = await registerPersonAction(scope.orgSlug, values, personKey.current);
    if (!person.ok) {
      setFailure(person);
      if (person.fieldErrors?.fullName) form.setError("fullName", { message: person.fieldErrors.fullName });
      if (person.fieldErrors?.phone) form.setError("phone", { message: person.fieldErrors.phone });
      handleFailure(person, () => undefined);
      return;
    }
    if (!withMembership) {
      onDone({ person: person.data, membership: "skipped" });
      return;
    }
    const membership = await registerMembershipAction(
      scope.orgSlug,
      person.data.id,
      membershipKey.current,
    );
    onDone({
      person: person.data,
      membership: membership.ok ? "registered" : { failed: membership },
    });
  });

  return (
    <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
      <ol className="flex gap-2 text-xs font-medium text-muted-foreground" aria-label="Steps">
        <li className="rounded-full bg-muted px-2.5 py-1">1 Search</li>
        <li className="rounded-full bg-primary px-2.5 py-1 text-primary-foreground" aria-current="step">2 Details</li>
      </ol>
      {failure && failure.kind !== "input" ? (
        <FormError message={failure.message} correlationId={failure.correlationId} />
      ) : null}
      <FieldGroup>
        <Field data-invalid={Boolean(errors.fullName) || undefined}>
          <FieldLabel htmlFor="fullName">
            Full name <span aria-hidden className="text-destructive">*</span>
          </FieldLabel>
          <Input
            id="fullName"
            autoComplete="off"
            maxLength={200}
            aria-invalid={Boolean(errors.fullName) || undefined}
            aria-required
            {...form.register("fullName")}
          />
          {errors.fullName ? <FieldError>{errors.fullName.message}</FieldError> : null}
        </Field>
        <Field data-invalid={Boolean(errors.phone) || undefined}>
          <FieldLabel htmlFor="phone">Phone (optional)</FieldLabel>
          <Input
            id="phone"
            type="tel"
            inputMode="tel"
            autoComplete="off"
            maxLength={50}
            placeholder="+233 20 000 0000"
            aria-invalid={Boolean(errors.phone) || undefined}
            aria-describedby="phone-help"
            {...form.register("phone")}
          />
          <FieldDescription id="phone-help">Digits, spaces and + ( ) . / - only.</FieldDescription>
          {errors.phone ? <FieldError>{errors.phone.message}</FieldError> : null}
        </Field>
        {canRegisterMembership ? (
          <Field orientation="horizontal">
            <Checkbox
              id="with-membership"
              checked={withMembership}
              onCheckedChange={(value) => setWithMembership(value === true)}
            />
            <div className="flex flex-col gap-0.5">
              <FieldLabel htmlFor="with-membership">Also register a membership</FieldLabel>
              <FieldDescription>
                Creates a registration awaiting approval. It is not a membership until approved.
              </FieldDescription>
            </div>
          </Field>
        ) : null}
      </FieldGroup>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? <Spinner /> : null}
          {withMembership ? "Record person and register" : "Record person"}
        </Button>
        <Button type="button" variant="ghost" onClick={onBack} disabled={isSubmitting}>
          Back to search
        </Button>
      </div>
    </form>
  );
}

function Result({ scope, outcome }: { scope: Scope; outcome: Outcome }) {
  const profile = `/o/${scope.orgSlug}/people/${outcome.person.id}`;
  return (
    <div className="flex flex-col gap-4" role="status">
      <Notice tone="success" title={`${outcome.person.fullName} is recorded`} icon={<CircleCheckIcon />}>
        {outcome.membership === "registered"
          ? "A membership registration was also created. It is awaiting approval."
          : "No membership was registered."}
      </Notice>
      {typeof outcome.membership === "object" ? (
        <Notice tone="warning" title="The membership registration did not go through" icon={<TriangleAlertIcon />}>
          {outcome.membership.failed.message} The person is recorded; you can register the
          membership from their profile.
          {outcome.membership.failed.correlationId ? (
            <span className="mt-1 block text-xs">
              Reference: <code className="font-mono">{outcome.membership.failed.correlationId}</code>
            </span>
          ) : null}
        </Notice>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button asChild>
          <Link href={profile}>Open profile</Link>
        </Button>
        <Button asChild variant="outline">
          <a href={`/o/${scope.orgSlug}/people/new`}>Add another person</a>
        </Button>
      </div>
    </div>
  );
}
