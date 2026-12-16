"use client";

import { CheckIcon, ChevronDownIcon, XIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

import { bandRange, type DirectoryFilters } from "../schemas";

export type UnitOption = { id: string; name: string; depth: number; classification: string };
export type AgeGroupOption = {
  id: string;
  label: string;
  minAge: number;
  maxAge: number | null;
  children: { id: string; label: string; minAge: number; maxAge: number | null }[];
};

export type ScopeOptions = {
  /** Null when the caller may not filter by unit (no participation.read). */
  units: UnitOption[] | null;
  /** Null when the caller may not filter by role (no responsibility.read). */
  roles: string[] | null;
  /** Null when the caller may not filter by age (no person_detail.read, or settings unavailable). */
  ageGroups: AgeGroupOption[] | null;
};

const GENDERS = [
  { value: "FEMALE", label: "Female" },
  { value: "MALE", label: "Male" },
  { value: "UNKNOWN", label: "Not recorded" },
] as const;

/**
 * Unit, role, gender and age group as one row of chips. Each chip opens a
 * searchable list; an active chip names its value and clears with one tap.
 * Options the caller may not filter by are not offered (the API refuses them).
 */
export function ScopeFilters({
  value,
  options,
  onChange,
  className,
}: {
  value: DirectoryFilters;
  options: ScopeOptions;
  onChange: (next: DirectoryFilters) => void;
  className?: string;
}) {
  const set = (patch: Partial<DirectoryFilters>) => {
    const next = { ...value, ...patch };
    for (const key of Object.keys(next) as (keyof DirectoryFilters)[]) {
      if (next[key] === undefined) delete next[key];
    }
    onChange(next);
  };

  const unitName = options.units?.find((unit) => unit.id === value.unitId)?.name;
  const ageName = ageGroupLabel(options.ageGroups, value.ageGroup);
  const genderName = GENDERS.find((g) => g.value === value.gender)?.label;

  return (
    <div
      className={cn(
        "-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden",
        className,
      )}
      role="group"
      aria-label="Filters"
    >
      {options.units ? (
        <ChoiceChip
          label="Unit"
          current={value.unitId ? (unitName ?? "Selected unit") : null}
          onClear={() => set({ unitId: undefined })}
          searchPlaceholder="Search units"
          empty="No unit matches."
          groups={[
            {
              heading: null,
              items: options.units.map((unit) => ({
                value: unit.id,
                label: unit.name,
                hint: unit.classification,
                depth: unit.depth,
                keywords: [unit.classification],
              })),
            },
          ]}
          selected={value.unitId}
          onSelect={(id) => set({ unitId: id })}
        />
      ) : null}
      {options.roles ? (
        <ChoiceChip
          label="Role"
          current={value.roleTitle ?? null}
          onClear={() => set({ roleTitle: undefined })}
          searchPlaceholder="Search roles"
          empty={options.roles.length === 0 ? "No positions or functions are defined yet." : "No role matches."}
          groups={[{ heading: null, items: options.roles.map((title) => ({ value: title, label: title })) }]}
          selected={value.roleTitle}
          onSelect={(title) => set({ roleTitle: title })}
        />
      ) : null}
      <ChoiceChip
        label="Gender"
        current={genderName ?? null}
        onClear={() => set({ gender: undefined })}
        groups={[{ heading: null, items: GENDERS.map((g) => ({ value: g.value, label: g.label })) }]}
        selected={value.gender}
        onSelect={(gender) => set({ gender: gender as DirectoryFilters["gender"] })}
      />
      {options.ageGroups ? (
        <ChoiceChip
          label="Age group"
          current={ageName}
          onClear={() => set({ ageGroup: undefined })}
          groups={[
            ...options.ageGroups.map((group) => ({
              heading: null,
              items: [
                { value: group.id, label: group.label, hint: bandRange(group) },
                ...group.children.map((child) => ({
                  value: child.id,
                  label: child.label,
                  hint: bandRange(child),
                  depth: 1,
                })),
              ],
            })),
            { heading: null, items: [{ value: "unknown", label: "Age not recorded" }] },
          ]}
          selected={value.ageGroup}
          onSelect={(id) => set({ ageGroup: id })}
        />
      ) : null}
    </div>
  );
}

export function ageGroupLabel(groups: AgeGroupOption[] | null, id: string | undefined): string | null {
  if (!id) return null;
  if (id === "unknown") return "Age not recorded";
  for (const group of groups ?? []) {
    if (group.id === id) return group.label;
    const child = group.children.find((c) => c.id === id);
    if (child) return child.label;
  }
  return "Selected age group";
}

type Choice = { value: string; label: string; hint?: string; depth?: number; keywords?: string[] };

function ChoiceChip({
  label,
  current,
  onClear,
  groups,
  selected,
  onSelect,
  searchPlaceholder,
  empty = "Nothing matches.",
}: {
  label: string;
  current: string | null;
  onClear: () => void;
  groups: { heading: string | null; items: Choice[] }[];
  selected: string | undefined;
  onSelect: (value: string) => void;
  searchPlaceholder?: string;
  empty?: string;
}) {
  const [open, setOpen] = useState(false);
  const active = current !== null;
  const count = groups.reduce((n, g) => n + g.items.length, 0);
  return (
    <div
      className={cn(
        "inline-flex h-9 max-w-full shrink-0 items-center rounded-full border bg-card text-sm transition-colors",
        active && "border-primary/40 bg-primary/[0.06]",
      )}
    >
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className={cn(
              "inline-flex h-full min-w-0 items-center gap-1.5 rounded-full pr-2 pl-3.5 font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring",
              active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
              !active && "pr-3",
            )}
            aria-label={active ? `${label}: ${current}. Change` : `Filter by ${label.toLowerCase()}`}
          >
            <span className={cn(active && "text-muted-foreground")}>{label}</span>
            {active ? <span className="max-w-[11rem] truncate text-foreground">{current}</span> : null}
            {!active ? <ChevronDownIcon className="size-3.5" aria-hidden /> : null}
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-[min(20rem,calc(100vw-2rem))] p-0">
          <Command>
            {searchPlaceholder && count > 7 ? <CommandInput placeholder={searchPlaceholder} /> : null}
            <CommandList className="max-h-72">
              <CommandEmpty>{empty}</CommandEmpty>
              {groups.map((group, index) => (
                <CommandGroup key={index} heading={group.heading ?? undefined}>
                  {group.items.map((item) => (
                    <CommandItem
                      key={item.value}
                      value={`${item.label} ${item.value}`}
                      keywords={item.keywords}
                      onSelect={() => {
                        onSelect(item.value);
                        setOpen(false);
                      }}
                      className="gap-2"
                    >
                      <span
                        className="flex min-w-0 flex-1 items-baseline gap-2"
                        style={{ paddingLeft: `${Math.min(item.depth ?? 0, 4) * 0.875}rem` }}
                      >
                        <span className="truncate">{item.label}</span>
                        {item.hint ? (
                          <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{item.hint}</span>
                        ) : null}
                      </span>
                      <CheckIcon
                        className={cn("size-4 shrink-0", selected === item.value ? "opacity-100" : "opacity-0")}
                        aria-hidden
                      />
                    </CommandItem>
                  ))}
                </CommandGroup>
              ))}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {active ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onClear}
          aria-label={`Clear ${label.toLowerCase()} filter`}
          className="mr-0.5 size-7 rounded-full text-muted-foreground hover:text-foreground"
        >
          <XIcon className="size-3.5" aria-hidden />
        </Button>
      ) : null}
    </div>
  );
}
