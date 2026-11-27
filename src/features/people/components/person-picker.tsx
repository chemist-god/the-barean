"use client";

import { CheckIcon, SearchIcon, UserIcon } from "lucide-react";
import { useId, useState } from "react";

import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

import { usePeopleSearch, type PersonHit } from "../use-people-search";

type Scope = { orgSlug: string; organizationId: string; sessionId: string };

/**
 * Pick one person through the server-scoped search. A listbox of results
 * the keyboard can reach; selection is explicit.
 */
export function PersonPicker({
  scope,
  label,
  selected,
  onSelect,
  exclude,
}: {
  scope: Scope;
  label: string;
  selected: PersonHit | null;
  onSelect: (person: PersonHit | null) => void;
  exclude?: ReadonlySet<string>;
}) {
  const id = useId();
  const [input, setInput] = useState("");
  const search = usePeopleSearch(scope, input);
  const items = (search.data?.items ?? []).filter((person) => !exclude?.has(person.id));

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={`${id}-input`} className="text-sm font-medium">
        {label}
      </label>
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input
          id={`${id}-input`}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Type at least two letters of a name"
          className="pl-9"
          autoComplete="off"
          maxLength={100}
          aria-controls={`${id}-list`}
        />
      </div>
      <div aria-live="polite" className="min-h-6 text-sm text-muted-foreground">
        {search.isFetching ? (
          <span className="flex items-center gap-2">
            <Spinner /> Searching…
          </span>
        ) : search.error ? (
          <span className="text-destructive">
            {search.error.kind === "forbidden" ? "You can't search people." : "Search is unavailable right now."}
          </span>
        ) : search.data && items.length === 0 ? (
          "No matching people."
        ) : null}
      </div>
      {items.length > 0 ? (
        <ul id={`${id}-list`} role="listbox" aria-label="Matching people" className="flex max-h-60 flex-col overflow-y-auto rounded-lg border">
          {items.map((person) => {
            const isSelected = selected?.id === person.id;
            return (
              <li key={person.id} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => onSelect(isSelected ? null : person)}
                  className={cn(
                    "flex w-full items-center gap-3 border-b px-3 py-2.5 text-left text-sm last:border-b-0 hover:bg-accent",
                    isSelected && "bg-accent",
                  )}
                >
                  <UserIcon className="size-4 text-muted-foreground" aria-hidden />
                  <span className="flex-1 font-medium">{person.fullName}</span>
                  <span className="text-xs text-muted-foreground">{person.phone ?? ""}</span>
                  {isSelected ? <CheckIcon className="size-4 text-primary" aria-hidden /> : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
      {selected ? (
        <p className="text-sm">
          Selected: <strong>{selected.fullName}</strong>
        </p>
      ) : null}
    </div>
  );
}
