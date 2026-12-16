"use client";

import { CheckCircle2Icon, DownloadIcon, FileUpIcon, TriangleAlertIcon, UsersIcon } from "lucide-react";
import Link from "next/link";
import { useId, useRef, useState } from "react";

import { ConfirmDialog } from "@/components/patterns/confirm-dialog";
import { FormError } from "@/components/patterns/form-error";
import { handleFailure, newIdempotencyKey, useActionHandler } from "@/components/patterns/use-server-action";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Spinner } from "@/components/ui/spinner";
import { failureMessage, type ActionFailure } from "@/lib/action-result";
import { formatCount } from "@/lib/format";
import { cn } from "@/lib/utils";

import { bulkRegisterAction, commitImportAction, discardImportAction } from "../actions";
import type { PersonImport } from "../schemas";

const MAX_BYTES = 2 * 1024 * 1024;
const COLUMNS: [string, string][] = [
  ["Full name", "or First name and Surname"],
  ["Gender", "Female or Male, F or M"],
  ["Phone", "Mobile, Contact"],
  ["Alternate phone", "optional"],
  ["Email", "optional"],
  ["Date of birth", "DD/MM/YYYY or YYYY-MM-DD"],
  ["Place of birth", "optional"],
  ["Nationality", "optional"],
];
const TEMPLATE = "Full name,Gender,Phone,Email,Date of birth\r\nAma Mensah,Female,024 000 0000,,14/03/1990\r\n";
const GENDER_LABELS: Record<string, string> = { FEMALE: "Female", MALE: "Male" };
const REASONS = { PHONE: "same phone", EMAIL: "same email", NAME: "same name" } as const;

type Filter = "all" | "problems" | "duplicates";

export function ImportWizard({
  orgSlug,
  directoryHref,
  can,
}: {
  orgSlug: string;
  directoryHref: string;
  can: { register: boolean; personDetails: boolean; readPeople: boolean };
}) {
  const [draft, setDraft] = useState<PersonImport | null>(null);

  if (!draft) return <ChooseFile orgSlug={orgSlug} personDetails={can.personDetails} onUploaded={setDraft} />;
  if (draft.status === "COMMITTED")
    return <Done orgSlug={orgSlug} draft={draft} directoryHref={directoryHref} canRegister={can.register} onAnother={() => setDraft(null)} />;
  return <Review orgSlug={orgSlug} draft={draft} readPeople={can.readPeople} onChange={setDraft} onDiscarded={() => setDraft(null)} />;
}

function ChooseFile({
  orgSlug,
  personDetails,
  onUploaded,
}: {
  orgSlug: string;
  personDetails: boolean;
  onUploaded: (draft: PersonImport) => void;
}) {
  const id = useId();
  const [pending, setPending] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [failure, setFailure] = useState<{ message: string; correlationId: string | null } | null>(null);

  const upload = async (file: File | undefined) => {
    if (!file || pending) return;
    setFailure(null);
    if (!/\.(csv|txt)$/i.test(file.name) && file.type !== "text/csv") {
      setFailure({ message: "Choose a .csv file. In Excel or Google Sheets, use Save as or Download as CSV.", correlationId: null });
      return;
    }
    if (file.size > MAX_BYTES) {
      setFailure({ message: failureMessage("invalid", "IMPORT_FILE_TOO_LARGE"), correlationId: null });
      return;
    }
    setPending(true);
    try {
      const response = await fetch(`/api/o/${orgSlug}/people/imports?fileName=${encodeURIComponent(file.name)}`, {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "text/csv" },
        body: await file.text(),
      });
      const body = (await response.json().catch(() => null)) as
        | (PersonImport & { kind?: undefined })
        | { kind: ActionFailure["kind"]; code: string | null; correlationId?: string | null }
        | null;
      if (response.ok && body && !("kind" in body && body.kind)) {
        onUploaded(body as PersonImport);
        return;
      }
      const kind = (body && "kind" in body && body.kind) || "unavailable";
      const code = (body && "code" in body ? body.code : null) ?? null;
      const message = failureMessage(kind, code);
      handleFailure({ ok: false, kind, code, correlationId: null, message }, () => undefined);
      setFailure({ message, correlationId: (body && "correlationId" in body ? body.correlationId : null) ?? null });
    } catch {
      setFailure({ message: "The file could not be sent. Check your connection and try again.", correlationId: null });
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="grid max-w-5xl gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="flex flex-col gap-3">
        {failure ? <FormError message={failure.message} correlationId={failure.correlationId} /> : null}
        <label
          htmlFor={`${id}-file`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            void upload(e.dataTransfer.files[0]);
          }}
          className={cn(
            "flex min-h-56 cursor-pointer flex-col items-center justify-center gap-3 rounded-[14px] border-2 border-dashed bg-card px-6 py-10 text-center transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
            dragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/60",
            pending && "pointer-events-none opacity-70",
          )}
        >
          {pending ? <Spinner className="size-6" /> : <FileUpIcon className="size-8 text-muted-foreground" aria-hidden />}
          <span className="font-medium">{pending ? "Checking your file…" : "Choose a CSV file, or drop it here"}</span>
          <span className="text-sm text-muted-foreground">Up to 2,000 people and 2 MB. Nothing is saved until you confirm.</span>
          <input
            id={`${id}-file`}
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            disabled={pending}
            onChange={(e) => {
              void upload(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
      </div>
      <aside className="rounded-[14px] border bg-card p-4">
        <h2 className="font-heading text-base font-semibold">Columns we read</h2>
        <p className="mb-3 text-[13px] text-muted-foreground">The first row must hold the headings. Other columns are ignored.</p>
        <dl className="flex flex-col gap-2 text-sm">
          {COLUMNS.map(([name, hint], i) => (
            <div key={name} className={cn(i >= 5 && !personDetails && "opacity-60")}>
              <dt className="font-medium">{name}</dt>
              <dd className="text-[13px] text-muted-foreground">
                {i >= 5 && !personDetails ? "Ignored: your role cannot set personal details" : hint}
              </dd>
            </div>
          ))}
        </dl>
        <Button
          variant="outline"
          size="sm"
          className="mt-4 w-full"
          onClick={() => {
            const url = URL.createObjectURL(new Blob(["﻿" + TEMPLATE], { type: "text/csv;charset=utf-8" }));
            const a = document.createElement("a");
            a.href = url;
            a.download = "people-template.csv";
            a.click();
            URL.revokeObjectURL(url);
          }}
        >
          <DownloadIcon aria-hidden /> Download a template
        </Button>
      </aside>
    </div>
  );
}

function Review({
  orgSlug,
  draft,
  readPeople,
  onChange,
  onDiscarded,
}: {
  orgSlug: string;
  draft: PersonImport;
  readPeople: boolean;
  onChange: (draft: PersonImport) => void;
  onDiscarded: () => void;
}) {
  const [skip, setSkip] = useState(() => new Set(draft.rows.filter((r) => r.duplicates.length > 0).map((r) => r.line)));
  const [filter, setFilter] = useState<Filter>(draft.summary.invalid > 0 ? "problems" : draft.summary.possibleDuplicates > 0 ? "duplicates" : "all");
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<ActionFailure | null>(null);
  const key = useRef(newIdempotencyKey());
  const handle = useActionHandler();

  const valid = draft.rows.filter((r) => r.errors.length === 0);
  const toCreate = valid.filter((r) => !skip.has(r.line)).length;
  const shown = draft.rows.filter((r) =>
    filter === "problems" ? r.errors.length > 0 : filter === "duplicates" ? r.duplicates.length > 0 : true,
  );
  const fields = ["fullName", "phone", "email", "gender", "dateOfBirth"].filter((f) => draft.rows.some((r) => r.values[f]));

  return (
    <div className="flex flex-col gap-5 pb-24">
      {failure ? <FormError message={failure.message} correlationId={failure.correlationId} /> : null}
      <div className="grid grid-cols-2 overflow-hidden rounded-[14px] border bg-card sm:grid-cols-4">
        {(
          [
            ["Rows in the file", draft.summary.rows, null],
            ["Ready to create", draft.summary.valid, null],
            ["With problems", draft.summary.invalid, draft.summary.invalid > 0 ? "text-destructive" : null],
            ["Possible duplicates", draft.summary.possibleDuplicates, draft.summary.possibleDuplicates > 0 ? "text-warning" : null],
          ] as const
        ).map(([label, value, tone], i) => (
          <div key={label} className={cn("px-4 py-3", i % 2 === 1 && "border-l", i >= 2 && "max-sm:border-t", i === 2 && "sm:border-l")}>
            <p className="text-[13px] text-muted-foreground">{label}</p>
            <p className={cn("font-heading text-2xl font-semibold tabular-nums", tone)}>{formatCount(value)}</p>
          </div>
        ))}
      </div>

      <p className="text-sm text-muted-foreground">
        <span className="font-medium text-foreground">{draft.fileName}</span> · Read {draft.columns.recognized.join(", ")}
        {draft.columns.ignored.length > 0 ? <> · Ignored {draft.columns.ignored.join(", ")}</> : null}
      </p>

      <section aria-label="Rows" className="overflow-hidden rounded-[14px] border bg-card">
        <div role="radiogroup" aria-label="Show rows" className="flex gap-1 overflow-x-auto border-b px-2">
          {(
            [
              ["all", `All ${formatCount(draft.summary.rows)}`],
              ["problems", `Problems ${formatCount(draft.summary.invalid)}`],
              ["duplicates", `Duplicates ${formatCount(draft.summary.possibleDuplicates)}`],
            ] as [Filter, string][]
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={filter === value}
              onClick={() => setFilter(value)}
              className={cn(
                "inline-flex h-11 shrink-0 items-center border-b-2 px-3 text-sm font-medium transition-colors",
                filter === value ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        {shown.length === 0 ? (
          <p className="px-4 py-6 text-sm text-muted-foreground">No rows here.</p>
        ) : (
          <ul className="max-h-[60vh] divide-y overflow-y-auto">
            {shown.slice(0, 500).map((row) => {
              const ok = row.errors.length === 0;
              const included = ok && !skip.has(row.line);
              return (
                <li key={row.line} className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-3 px-4 py-3">
                  <Checkbox
                    className="mt-0.5"
                    checked={included}
                    disabled={!ok}
                    aria-label={`Create line ${row.line}${row.values.fullName ? `, ${row.values.fullName}` : ""}`}
                    onCheckedChange={(checked) =>
                      setSkip((s) => {
                        const next = new Set(s);
                        if (checked) next.delete(row.line);
                        else next.add(row.line);
                        return next;
                      })
                    }
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <span className={cn("font-medium", !included && "text-muted-foreground")}>
                        {row.values.fullName || [row.values.givenName, row.values.familyName].filter(Boolean).join(" ") || "No name"}
                      </span>
                      <span className="text-xs text-muted-foreground tabular-nums">Line {row.line}</span>
                    </div>
                    <p className="truncate text-[13px] text-muted-foreground">
                      {fields
                        .filter((f) => f !== "fullName")
                        .map((f) => (f === "gender" ? GENDER_LABELS[row.values[f] ?? ""] ?? row.values[f] : row.values[f]))
                        .filter(Boolean)
                        .join(" · ") || "—"}
                    </p>
                    {row.errors.map((e) => (
                      <p key={e} className="mt-1 flex items-start gap-1.5 text-[13px] text-destructive">
                        <TriangleAlertIcon className="mt-0.5 size-3.5 shrink-0" aria-hidden /> {e}
                      </p>
                    ))}
                    {row.duplicates.map((d, i) => (
                      <p key={i} className="mt-1 text-[13px] text-warning">
                        Looks like{" "}
                        {d.personId && readPeople ? (
                          <Link href={`/o/${orgSlug}/people/${d.personId}`} target="_blank" className="font-medium underline underline-offset-2">
                            {d.fullName}
                          </Link>
                        ) : (
                          <span className="font-medium">{d.fullName}</span>
                        )}{" "}
                        ({REASONS[d.reason]}
                        {d.line ? `, line ${d.line} of this file` : ", already on record"})
                      </p>
                    ))}
                  </div>
                </li>
              );
            })}
            {shown.length > 500 ? (
              <li className="px-4 py-3 text-sm text-muted-foreground">
                Showing the first 500 of {formatCount(shown.length)} rows. All are imported as chosen.
              </li>
            ) : null}
          </ul>
        )}
      </section>

      <div className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-3 rounded-[14px] border bg-popover px-4 py-3 shadow-overlay lg:left-[84px]">
        <p className="text-sm">
          <span className="font-medium tabular-nums">{formatCount(toCreate)}</span> {toCreate === 1 ? "person" : "people"} will be
          created
          {draft.summary.invalid + skip.size > 0 ? (
            <span className="block text-xs text-muted-foreground">
              {formatCount(draft.summary.invalid + [...skip].filter((l) => valid.some((r) => r.line === l)).length)} left out
            </span>
          ) : null}
        </p>
        <div className="flex gap-2">
          <ConfirmDialog
            trigger={
              <Button variant="ghost" disabled={pending}>
                Discard
              </Button>
            }
            title="Discard this import?"
            description="Nobody from this file is created. You can upload it again later."
            confirmLabel="Discard import"
            destructive
            onConfirm={async () => {
              const result = await handle(() => discardImportAction(orgSlug, draft.id), "Import discarded.");
              if (result.ok) onDiscarded();
              return result;
            }}
          />
          <Button
            disabled={toCreate === 0 || pending}
            onClick={async () => {
              setPending(true);
              setFailure(null);
              const result = await handle(
                () => commitImportAction(orgSlug, draft.id, [...skip], key.current),
                (data) => `${formatCount(data.result?.created ?? 0)} people created.`,
              );
              setPending(false);
              if (result.ok) onChange(result.data);
              else setFailure(result);
            }}
          >
            {pending ? <Spinner /> : null}
            Create {formatCount(toCreate)}
          </Button>
        </div>
      </div>
    </div>
  );
}

function Done({
  orgSlug,
  draft,
  directoryHref,
  canRegister,
  onAnother,
}: {
  orgSlug: string;
  draft: PersonImport;
  directoryHref: string;
  canRegister: boolean;
  onAnother: () => void;
}) {
  const ids = draft.result?.personIds ?? [];
  const [registered, setRegistered] = useState<number | null>(null);
  const [pending, setPending] = useState(false);
  const key = useRef(newIdempotencyKey());
  const handle = useActionHandler();

  return (
    <div className="flex max-w-2xl flex-col items-start gap-4 rounded-[14px] border bg-card p-5">
      <CheckCircle2Icon className="size-8 text-success" aria-hidden />
      <div>
        <h2 className="font-heading text-lg font-semibold">
          {formatCount(draft.result?.created ?? 0)} {draft.result?.created === 1 ? "person" : "people"} added
        </h2>
        <p className="text-sm text-muted-foreground">
          {draft.result?.skipped ? `${formatCount(draft.result.skipped)} rows were left out. ` : ""}
          They are on record but not yet members.
        </p>
      </div>
      {canRegister && ids.length > 0 && registered === null ? (
        <div className="w-full rounded-lg border bg-muted/30 p-3">
          <p className="text-sm">Register them for membership now? Each registration still waits for approval.</p>
          <Button
            className="mt-3"
            disabled={pending}
            onClick={async () => {
              setPending(true);
              let done = 0;
              for (let i = 0; i < ids.length; i += 100) {
                const chunk = ids.slice(i, i + 100);
                const result = await handle(() => bulkRegisterAction(orgSlug, chunk, `${key.current}-${i}`));
                if (!result.ok) break;
                done += result.data.done;
              }
              setPending(false);
              setRegistered(done);
            }}
          >
            {pending ? <Spinner /> : <UsersIcon aria-hidden />}
            Register {formatCount(ids.length)} for membership
          </Button>
        </div>
      ) : null}
      {registered !== null ? (
        <p className="text-sm">
          {formatCount(registered)} registered. They appear in{" "}
          <Link href={`/o/${orgSlug}/membership/approvals`} className="font-medium underline underline-offset-2">
            Approvals
          </Link>
          .
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="outline">
          <Link href={`${directoryHref}?membership=NONE`}>See them in the directory</Link>
        </Button>
        <Button variant="ghost" onClick={onAnother}>
          Import another file
        </Button>
      </div>
    </div>
  );
}
