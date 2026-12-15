"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AwardIcon, PlusIcon, Undo2Icon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";

import { ConfirmDialog } from "@/components/patterns/confirm-dialog";
import { FormError } from "@/components/patterns/form-error";
import { Section } from "@/components/patterns/page-header";
import { EmptyState } from "@/components/patterns/states";
import { StatusBadge } from "@/components/patterns/status-badge";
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
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import type { ActionFailure } from "@/lib/action-result";
import { formatDate, TIME_ZONE } from "@/lib/format";
import { cn } from "@/lib/utils";

import { awardAchievementAction, revokeAchievementAction } from "../actions";
import { awardInputSchema, type Achievement, type AchievementType, type AwardInput } from "../schemas";

/** Today in Ghana (UTC), as the API checks it. */
function today(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(new Date());
}

/** Milestones the church records for a person (baptism, courses, service). */
export function AchievementsPanel({
  orgSlug,
  personId,
  items,
  types,
  canAward,
  canDefine,
}: {
  orgSlug: string;
  personId: string;
  items: Achievement[];
  types: AchievementType[];
  canAward: boolean;
  canDefine: boolean;
}) {
  const handle = useActionHandler();
  const sorted = [...items].sort((a, b) => b.achievedOn.localeCompare(a.achievedOn));
  const record =
    canAward && types.length > 0 ? <AwardDialog orgSlug={orgSlug} personId={personId} types={types} /> : null;

  return (
    <Section
      title="Achievements"
      description="Milestones recorded for this person. A revoked entry stays in the history."
      actions={record}
      className="rounded-[14px]"
      contentClassName="p-0"
    >
      {canAward && types.length === 0 ? (
        <p className="border-b px-4 py-3 text-sm text-muted-foreground">
          No kinds of achievement are defined yet.{" "}
          {canDefine ? (
            <Link href={`/o/${orgSlug}/membership/settings/achievements`} className="font-medium text-primary hover:underline">
              Define them in Membership settings
            </Link>
          ) : (
            "Ask an administrator to define them."
          )}
        </p>
      ) : null}
      {sorted.length === 0 ? (
        <EmptyState icon={AwardIcon} title="No achievements recorded" className="rounded-none border-0 bg-transparent" />
      ) : (
        <ul className="divide-y">
          {sorted.map((a) => (
            <li key={a.id} className={cn("flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between", a.status === "REVOKED" && "opacity-70")}>
              <div className="flex min-w-0 gap-3">
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-foreground" aria-hidden>
                  <AwardIcon className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className={cn("font-medium", a.status === "REVOKED" && "line-through decoration-muted-foreground")}>{a.typeName}</p>
                  <p className="text-[13px] text-muted-foreground">
                    {formatDate(`${a.achievedOn}T12:00:00Z`)}
                    {a.category ? ` · ${a.category}` : ""}
                  </p>
                  {a.note ? <p className="mt-1 text-sm text-pretty text-foreground/85">{a.note}</p> : null}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2 pl-12 sm:pl-0">
                <StatusBadge kind="achievement" status={a.status} />
                {a.status === "ACTIVE" && canAward ? (
                  <ConfirmDialog
                    trigger={
                      <Button size="sm" variant="ghost">
                        <Undo2Icon aria-hidden /> Revoke
                      </Button>
                    }
                    title={`Revoke “${a.typeName}”?`}
                    description={<p>Use this when it was recorded by mistake. The entry stays in the history as revoked.</p>}
                    confirmLabel="Revoke"
                    destructive
                    onConfirm={() => handle(() => revokeAchievementAction(orgSlug, a.id), "Achievement revoked.")}
                  />
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

function AwardDialog({ orgSlug, personId, types }: { orgSlug: string; personId: string; types: AchievementType[] }) {
  const [open, setOpen] = useState(false);
  const [failure, setFailure] = useState<ActionFailure | null>(null);
  const [key, setKey] = useState(newIdempotencyKey);
  const handle = useActionHandler();
  const form = useForm<AwardInput>({
    resolver: zodResolver(awardInputSchema),
    defaultValues: { achievementTypeId: "", achievedOn: today(), note: null },
  });
  const { errors, isSubmitting } = form.formState;
  const submit = form.handleSubmit(async (values) => {
    setFailure(null);
    const result = await handle(() => awardAchievementAction(orgSlug, personId, values, key), "Achievement recorded.");
    if (result.ok) {
      setKey(newIdempotencyKey());
      setOpen(false);
      form.reset({ achievementTypeId: "", achievedOn: today(), note: null });
    } else setFailure(result);
  });
  const ordered = [...types].sort(
    (a, b) => (a.category ?? "~").localeCompare(b.category ?? "~") || a.name.localeCompare(b.name),
  );

  return (
    <Dialog open={open} onOpenChange={(next) => !isSubmitting && setOpen(next)}>
      <DialogTrigger asChild>
        <Button size="sm">
          <PlusIcon aria-hidden /> Record achievement
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>Record an achievement</DialogTitle>
            <DialogDescription>Choose what was achieved and when.</DialogDescription>
          </DialogHeader>
          {failure && failure.kind !== "input" ? <FormError message={failure.message} correlationId={failure.correlationId} /> : null}
          <FieldGroup>
            <Field data-invalid={Boolean(errors.achievementTypeId) || undefined}>
              <FieldLabel htmlFor="award-type">Achievement</FieldLabel>
              <Controller
                control={form.control}
                name="achievementTypeId"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="award-type" aria-invalid={Boolean(errors.achievementTypeId) || undefined}>
                      <SelectValue placeholder="Choose" />
                    </SelectTrigger>
                    <SelectContent>
                      {ordered.map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.name}
                          {t.category ? <span className="text-muted-foreground"> · {t.category}</span> : null}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.achievementTypeId ? <FieldError>{errors.achievementTypeId.message}</FieldError> : null}
            </Field>
            <Field data-invalid={Boolean(errors.achievedOn) || undefined}>
              <FieldLabel htmlFor="award-date">Date achieved</FieldLabel>
              <Input id="award-date" type="date" min="1900-01-01" max={today()} {...form.register("achievedOn")} />
              {errors.achievedOn ? <FieldError>{errors.achievedOn.message}</FieldError> : null}
            </Field>
            <Field data-invalid={Boolean(errors.note) || undefined}>
              <FieldLabel htmlFor="award-note">Note (optional)</FieldLabel>
              <Textarea
                id="award-note"
                maxLength={500}
                rows={3}
                {...form.register("note", { setValueAs: (v: string) => (v?.trim() ? v : null) })}
              />
              {errors.note ? <FieldError>{errors.note.message}</FieldError> : null}
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? <Spinner /> : null}
              Record
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
