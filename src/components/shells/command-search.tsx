"use client";

import { SearchIcon, UserIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { Spinner } from "@/components/ui/spinner";
import { usePeopleSearch } from "@/features/people/use-people-search";
import { flatItems } from "@/lib/nav-model";
import { normalizeSearch } from "@/lib/tenant-key";

import { NAV_ICONS } from "./nav-icons";
import type { ShellContext } from "./shell-types";

/**
 * ⌘K / Ctrl+K: jump to a screen, or find a person by name when the caller
 * holds person.read organization-wide. Results come from the API through
 * the BFF; nothing is cached outside this session's query client.
 */
export function CommandSearch({ context }: { context: ShellContext }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const people = usePeopleSearch(context, input, open && context.canSearchPeople);
  const items = flatItems(context.workspaces);
  const base = `/o/${context.orgSlug}`;
  const query = normalizeSearch(input);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const go = (href: string) => {
    setOpen(false);
    setInput("");
    router.push(href);
  };

  return (
    <>
      <Button
        variant="outline"
        onClick={() => setOpen(true)}
        className="h-10 w-full max-w-md justify-start gap-2 bg-card px-3 font-normal text-muted-foreground"
        aria-label={context.canSearchPeople ? "Search people and pages" : "Go to a page"}
      >
        <SearchIcon aria-hidden />
        <span className="truncate">
          {context.canSearchPeople ? "Search people and pages…" : "Go to…"}
        </span>
        <KbdGroup className="ml-auto hidden sm:inline-flex">
          <Kbd>Ctrl</Kbd>
          <Kbd>K</Kbd>
        </KbdGroup>
      </Button>
      <CommandDialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setInput("");
        }}
        title="Search"
        description={
          context.canSearchPeople ? "Find a person or jump to a page." : "Jump to a page."
        }
      >
        <Command shouldFilter={false}>
        <CommandInput
          value={input}
          onValueChange={setInput}
          placeholder={context.canSearchPeople ? "Type a name or a page…" : "Type a page…"}
        />
        <CommandList>
          <CommandEmpty>
            {people.isFetching ? "Searching…" : "No matches."}
          </CommandEmpty>
          <CommandGroup heading="Pages">
            {items
              .filter((item) =>
                input.trim() ? item.label.toLowerCase().includes(input.trim().toLowerCase()) : true,
              )
              .map((item) => {
                const Icon = NAV_ICONS[item.icon];
                return (
                  <CommandItem
                    key={item.key}
                    value={`page-${item.key}`}
                    onSelect={() => go(`${base}${item.path}`)}
                  >
                    <Icon aria-hidden />
                    {item.label}
                  </CommandItem>
                );
              })}
          </CommandGroup>
          {context.canSearchPeople && query ? (
            <>
              <CommandSeparator />
              <CommandGroup heading="People">
                {people.isFetching && !people.data ? (
                  <div className="flex items-center gap-2 px-2 py-3 text-sm text-muted-foreground" role="status">
                    <Spinner /> Searching people…
                  </div>
                ) : null}
                {people.error ? (
                  <div className="px-2 py-3 text-sm text-destructive" role="alert">
                    {people.error.kind === "forbidden"
                      ? "You can't search people."
                      : "People search is unavailable right now."}
                  </div>
                ) : null}
                {people.data?.items.map((person) => (
                  <CommandItem
                    key={person.id}
                    value={`person-${person.id}`}
                    onSelect={() => go(`${base}/people/${person.id}`)}
                  >
                    <UserIcon aria-hidden />
                    <span className="truncate">{person.fullName}</span>
                    {person.phone ? (
                      <span className="ml-auto text-xs text-muted-foreground">{person.phone}</span>
                    ) : null}
                  </CommandItem>
                ))}
                {people.data && people.data.items.length === 0 ? (
                  <div className="px-2 py-3 text-sm text-muted-foreground">No people match.</div>
                ) : null}
                {people.data?.more ? (
                  <CommandItem
                    value="people-all"
                    onSelect={() => go(`${base}/people?search=${encodeURIComponent(query)}`)}
                  >
                    <SearchIcon aria-hidden />
                    See all results in People
                  </CommandItem>
                ) : null}
              </CommandGroup>
            </>
          ) : null}
        </CommandList>
        </Command>
      </CommandDialog>
    </>
  );
}
