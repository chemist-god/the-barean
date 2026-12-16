"use client";

import { PlusIcon, SplitIcon, Trash2Icon, XIcon } from "lucide-react";
import { useId, useMemo, useState } from "react";

import { FormError } from "@/components/patterns/form-error";
import { useActionHandler } from "@/components/patterns/use-server-action";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import type { ActionFailure } from "@/lib/action-result";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

import { updateMembershipSettingsAction } from "../actions";
import type { MembershipSettings } from "../schemas";
import {
  endOf,
  MAX_AGE,
  MAX_GROUPS,
  MAX_SUBGROUPS,
  problemsOf,
  rangeText,
  toInput,
  type GroupDraft,
  type SubDraft,
} from "../age-group-draft";

type Role = "structure" | "group" | "none";
type Classification = { value: string; label: string; units: number };

let counter = 0;
const nextKey = () => `k${++counter}`;

function draftOf(settings: MembershipSettings): GroupDraft[] {
  return settings.ageGroups.map((g) => ({
    key: nextKey(),
    id: g.id,
    label: g.label,
    start: g.minAge,
    children: g.children.map((c) => ({ key: nextKey(), id: c.id, label: c.label, start: c.minAge })),
  }));
}


export function SettingsEditor({
  orgSlug,
  settings,
  classifications,
}: {
  orgSlug: string;
  settings: MembershipSettings;
  classifications: Classification[];
}) {
  // Remount on a new version: after a save, or when someone else saved first.
  return <Editor key={settings.version} orgSlug={orgSlug} settings={settings} classifications={classifications} />;
}

function Editor({
  orgSlug,
  settings,
  classifications,
}: {
  orgSlug: string;
  settings: MembershipSettings;
  classifications: Classification[];
}) {
  const initialGroups = useMemo(() => draftOf(settings), [settings]);
  const initialRoles = useMemo(() => {
    const roles: Record<string, Role> = {};
    for (const c of classifications) roles[c.value] = "none";
    for (const c of settings.groupings.structureClassifications) roles[c] = "structure";
    for (const c of settings.groupings.groupClassifications) roles[c] = "group";
    return roles;
  }, [settings, classifications]);

  const [groups, setGroups] = useState(initialGroups);
  const [roles, setRoles] = useState(initialRoles);
  const [kinds, setKinds] = useState(new Set(settings.groupings.leadershipKinds));
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<ActionFailure | null>(null);
  const handle = useActionHandler();

  const problems = problemsOf(groups);
  const input = {
    version: settings.version,
    ageGroups: toInput(groups),
    groupings: {
      structureClassifications: Object.keys(roles).filter((c) => roles[c] === "structure"),
      groupClassifications: Object.keys(roles).filter((c) => roles[c] === "group"),
      leadershipKinds: (["POSITION", "FUNCTION"] as const).filter((k) => kinds.has(k)),
    },
  };
  const initialInput = useMemo(
    () => ({
      ageGroups: toInput(initialGroups),
      groupings: {
        structureClassifications: Object.keys(initialRoles).filter((c) => initialRoles[c] === "structure"),
        groupClassifications: Object.keys(initialRoles).filter((c) => initialRoles[c] === "group"),
        leadershipKinds: (["POSITION", "FUNCTION"] as const).filter((k) => settings.groupings.leadershipKinds.includes(k)),
      },
    }),
    [initialGroups, initialRoles, settings],
  );
  const dirty =
    settings.isDefault ||
    JSON.stringify({ ageGroups: input.ageGroups, groupings: input.groupings }) !== JSON.stringify(initialInput);
  const valid = problems.size === 0 && kinds.size > 0;

  const update = (key: string, patch: Partial<SubDraft>) =>
    setGroups((gs) =>
      gs.map((g) => {
        if (g.key !== key) return { ...g, children: g.children.map((c) => (c.key === key ? { ...c, ...patch } : c)) };
        const next = { ...g, ...patch };
        // The first sub-group always starts with its parent.
        if (patch.start !== undefined && next.children[0]) {
          next.children = [{ ...next.children[0], start: patch.start }, ...next.children.slice(1)];
        }
        return next;
      }),
    );

  const save = async () => {
    setPending(true);
    setFailure(null);
    const result = await handle(() => updateMembershipSettingsAction(orgSlug, input), "Settings saved. Statistics use them from now on.");
    setPending(false);
    if (!result.ok) setFailure(result);
  };

  return (
    <div className="flex max-w-4xl flex-col gap-5 pb-24">
      {failure ? <FormError message={failure.message} correlationId={failure.correlationId} /> : null}

      <section aria-labelledby="age-groups" className="overflow-hidden rounded-[14px] border bg-card">
        <header className="flex flex-col gap-1 border-b px-4 py-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="age-groups" className="font-heading text-base leading-6 font-semibold">
              Age groups
            </h2>
            <p className="text-[13px] text-pretty text-muted-foreground">
              Set where each group starts. It runs until the next one begins; the last has no upper age. Split a
              group to see its parts on the overview.
            </p>
          </div>
        </header>
        <ol className="divide-y">
          {groups.map((g, i) => {
            const end = endOf(groups, i, null);
            const canSplit = g.children.length === 0 && (end === null || end - g.start >= 1);
            return (
              <li key={g.key} className="px-4 py-3">
                <BandRow
                  label={g.label}
                  start={g.start}
                  fixedStart={i === 0}
                  range={rangeText(g.start, end)}
                  problem={problems.get(g.key)}
                  onChange={(patch) => update(g.key, patch)}
                  actions={
                    <>
                      {canSplit ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            const second = end === null ? g.start + 10 : g.start + Math.max(1, Math.ceil((end - g.start + 1) / 2));
                            setGroups((gs) =>
                              gs.map((x) =>
                                x.key === g.key
                                  ? {
                                      ...x,
                                      children: [
                                        { key: nextKey(), id: null, label: `${g.label} (younger)`.slice(0, 40), start: g.start },
                                        { key: nextKey(), id: null, label: `${g.label} (older)`.slice(0, 40), start: Math.min(second, MAX_AGE) },
                                      ],
                                    }
                                  : x,
                              ),
                            );
                          }}
                        >
                          <SplitIcon aria-hidden /> Split
                        </Button>
                      ) : null}
                      {groups.length > 1 ? (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Remove ${g.label || "this group"}`}
                          onClick={() =>
                            setGroups((gs) => {
                              const rest = gs.filter((x) => x.key !== g.key);
                              if (i === 0 && rest[0]) rest[0] = { ...rest[0], start: 0, children: rest[0].children.map((c, j) => (j === 0 ? { ...c, start: 0 } : c)) };
                              return rest;
                            })
                          }
                        >
                          <Trash2Icon aria-hidden />
                        </Button>
                      ) : null}
                    </>
                  }
                />
                {g.children.length > 0 ? (
                  <div className="mt-3 ml-3 border-l-2 border-border pl-3 sm:ml-5 sm:pl-4">
                    <ol className="flex flex-col gap-3">
                      {g.children.map((c, j) => (
                        <li key={c.key}>
                          <BandRow
                            compact
                            label={c.label}
                            start={c.start}
                            fixedStart={j === 0}
                            range={rangeText(c.start, endOf(g.children, j, end))}
                            problem={problems.get(c.key)}
                            onChange={(patch) => update(c.key, patch)}
                            actions={
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label={`Remove ${c.label || "this sub-group"}`}
                                onClick={() =>
                                  setGroups((gs) =>
                                    gs.map((x) => {
                                      if (x.key !== g.key) return x;
                                      const rest = x.children.filter((y) => y.key !== c.key);
                                      if (rest.length < 2) return { ...x, children: [] };
                                      if (j === 0) rest[0] = { ...rest[0]!, start: x.start };
                                      return { ...x, children: rest };
                                    }),
                                  )
                                }
                              >
                                <XIcon aria-hidden />
                              </Button>
                            }
                          />
                        </li>
                      ))}
                    </ol>
                    {g.children.length < MAX_SUBGROUPS ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="mt-2"
                        onClick={() =>
                          setGroups((gs) =>
                            gs.map((x) => {
                              if (x.key !== g.key) return x;
                              const last = x.children[x.children.length - 1]!;
                              return {
                                ...x,
                                children: [...x.children, { key: nextKey(), id: null, label: "", start: Math.min(last.start + 1, end ?? MAX_AGE) }],
                              };
                            }),
                          )
                        }
                      >
                        <PlusIcon aria-hidden /> Add sub-group
                      </Button>
                    ) : null}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>
        {groups.length < MAX_GROUPS ? (
          <div className="border-t px-4 py-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                setGroups((gs) => [
                  ...gs,
                  { key: nextKey(), id: null, label: "", start: Math.min((gs[gs.length - 1]?.start ?? 0) + 10, MAX_AGE), children: [] },
                ])
              }
            >
              <PlusIcon aria-hidden /> Add age group
            </Button>
          </div>
        ) : null}
      </section>

      <section aria-labelledby="groupings" className="overflow-hidden rounded-[14px] border bg-card">
        <header className="border-b px-4 py-3">
          <h2 id="groupings" className="font-heading text-base leading-6 font-semibold">
            How units are counted
          </h2>
          <p className="text-[13px] text-pretty text-muted-foreground">
            Structure is how your church is organized, such as areas, districts and house churches. Church groups are
            the departments, ministries and fellowships people join. Each kind of unit is one or the other.
          </p>
        </header>
        {classifications.length === 0 ? (
          <p className="px-4 py-4 text-sm text-muted-foreground">
            No units yet, or your access does not include units. Kinds of unit appear here once units exist.
          </p>
        ) : (
          <ul className="divide-y">
            {classifications.map((c) => (
              <li key={c.value} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="font-medium">{c.label}</p>
                  <p className="text-[13px] text-muted-foreground tabular-nums">
                    {c.units} active {c.units === 1 ? "unit" : "units"}
                  </p>
                </div>
                <Segmented
                  label={`Count ${c.label} as`}
                  value={roles[c.value] ?? "none"}
                  onChange={(next) => setRoles((r) => ({ ...r, [c.value]: next }))}
                  options={[
                    { value: "structure", label: "Structure" },
                    { value: "group", label: "Church group" },
                    { value: "none", label: "Other" },
                  ]}
                />
              </li>
            ))}
          </ul>
        )}
        <fieldset className="border-t px-4 py-3">
          <legend className="sr-only">Leadership</legend>
          <p className="font-medium">Leadership counts</p>
          <p className="mb-2 text-[13px] text-muted-foreground">Which responsibilities show under Leadership on the overview.</p>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {(
              [
                ["POSITION", "Positions", "such as pastor or leader"],
                ["FUNCTION", "Functions", "such as usher or teacher"],
              ] as const
            ).map(([kind, label, hint]) => (
              <label key={kind} className="flex min-h-11 items-center gap-2.5 text-sm">
                <Checkbox
                  checked={kinds.has(kind)}
                  onCheckedChange={(checked) =>
                    setKinds((k) => {
                      const next = new Set(k);
                      if (checked) next.add(kind);
                      else next.delete(kind);
                      return next;
                    })
                  }
                />
                <span>
                  {label} <span className="text-muted-foreground">({hint})</span>
                </span>
              </label>
            ))}
          </div>
          {kinds.size === 0 ? <p className="text-[13px] text-destructive">Choose at least one.</p> : null}
        </fieldset>
      </section>

      <div
        className={cn(
          "fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-3 rounded-[14px] border bg-popover px-4 py-3 shadow-overlay transition-[opacity,translate] duration-200 motion-reduce:transition-none lg:left-[84px]",
          dirty ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0",
        )}
        aria-hidden={!dirty}
      >
        <p className="text-sm">
          {settings.isDefault ? (
            "Using the starting set. Save to make it your church’s own."
          ) : !valid ? (
            <span className="text-destructive">Fix the highlighted rows to save.</span>
          ) : (
            "You have unsaved changes."
          )}
          {settings.updatedAt ? (
            <span className="block text-xs text-muted-foreground">Last saved {formatDateTime(settings.updatedAt)}</span>
          ) : null}
        </p>
        <div className="flex gap-2">
          {!settings.isDefault ? (
            <Button
              variant="ghost"
              disabled={pending}
              tabIndex={dirty ? 0 : -1}
              onClick={() => {
                setGroups(initialGroups);
                setRoles(initialRoles);
                setKinds(new Set(settings.groupings.leadershipKinds));
                setFailure(null);
              }}
            >
              Discard
            </Button>
          ) : null}
          <Button disabled={!valid || pending} tabIndex={dirty ? 0 : -1} onClick={save}>
            {pending ? <Spinner /> : null}
            Save settings
          </Button>
        </div>
      </div>
    </div>
  );
}

function BandRow({
  label,
  start,
  fixedStart,
  range,
  problem,
  onChange,
  actions,
  compact = false,
}: {
  label: string;
  start: number;
  fixedStart: boolean;
  range: string;
  problem?: string;
  onChange: (patch: Partial<SubDraft>) => void;
  actions: React.ReactNode;
  compact?: boolean;
}) {
  const id = useId();
  return (
    <div>
      <div className="grid grid-cols-[minmax(0,1fr)_5.5rem] items-end gap-x-3 gap-y-1 sm:grid-cols-[minmax(0,1fr)_6rem_8rem_7rem]">
        <div className="flex flex-col gap-1">
          <label htmlFor={`${id}-label`} className="text-xs text-muted-foreground">
            {compact ? "Sub-group" : "Group"}
          </label>
          <Input
            id={`${id}-label`}
            value={label}
            maxLength={40}
            aria-invalid={problem ? true : undefined}
            aria-describedby={problem ? `${id}-problem` : undefined}
            placeholder={compact ? "e.g. Teens" : "e.g. Youth"}
            onChange={(e) => onChange({ label: e.target.value })}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={`${id}-start`} className="text-xs text-muted-foreground">
            From age
          </label>
          <Input
            id={`${id}-start`}
            type="number"
            inputMode="numeric"
            min={0}
            max={MAX_AGE}
            value={start}
            disabled={fixedStart}
            title={fixedStart ? "The first group always starts where its range starts" : undefined}
            className="tabular-nums"
            onChange={(e) => onChange({ start: e.target.value === "" ? 0 : Math.trunc(Number(e.target.value)) })}
          />
        </div>
        <p className="col-span-1 flex h-9 items-center text-sm text-muted-foreground tabular-nums sm:col-span-1">
          <span className="sr-only">Ages </span>
          {range}
        </p>
        <div className="flex h-9 items-center justify-end gap-1">{actions}</div>
      </div>
      {problem ? (
        <p id={`${id}-problem`} className="mt-1 text-[13px] text-destructive">
          {problem}
        </p>
      ) : null}
    </div>
  );
}

function Segmented<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex w-full rounded-lg border bg-muted/40 p-0.5 sm:w-auto">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => {
              if (!["ArrowRight", "ArrowLeft"].includes(e.key)) return;
              e.preventDefault();
              const i = options.findIndex((x) => x.value === value);
              const next = options[(i + (e.key === "ArrowRight" ? 1 : options.length - 1)) % options.length]!;
              onChange(next.value);
              (e.currentTarget.parentElement?.children[options.indexOf(next)] as HTMLElement | undefined)?.focus();
            }}
            tabIndex={active ? 0 : -1}
            className={cn(
              "min-h-9 flex-1 rounded-md px-3 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:flex-none",
              active ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
