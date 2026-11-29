"use client";

import { SearchIcon, UserIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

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
import { Spinner } from "@/components/ui/spinner";
import { usePeopleSearch } from "@/features/people/use-people-search";
import { flatItems } from "@/lib/nav-model";
import { normalizeSearch } from "@/lib/tenant-key";

import { NAV_ICONS } from "./nav-icons";
import type { ShellContext } from "./shell-types";

function useShortcutModifier(): string {
  return useSyncExternalStore(
    () => () => {},
    () => (/Mac|iPhone|iPad|iPod/.test(navigator.userAgent) ? "⌘" : "Ctrl"),
    () => "Ctrl",
  );
}

/**
 * ⌘K / Ctrl+K: jump to a screen, or find a person by name when the caller
 * holds person.read organization-wide. Results come from the API through
 * the BFF; nothing is cached outside this session's query client.
 */
type ShortcutBinding = {
  toggle: () => void;
  element: () => HTMLElement | null;
};

const shortcutBindings = new Set<ShortcutBinding>();
let shortcutListening = false;

function onShortcutKey(event: KeyboardEvent) {
  if (event.key.toLowerCase() !== "k" || (!event.metaKey && !event.ctrlKey)) return;
  const visible = [...shortcutBindings].find((binding) => {
    const element = binding.element();
    return !!element && element.getClientRects().length > 0;
  });
  const target = visible ?? [...shortcutBindings][0];
  if (!target) return;
  event.preventDefault();
  target.toggle();
}

function bindShortcut(binding: ShortcutBinding) {
  shortcutBindings.add(binding);
  if (!shortcutListening) {
    window.addEventListener("keydown", onShortcutKey);
    shortcutListening = true;
  }
  return () => {
    shortcutBindings.delete(binding);
    if (shortcutBindings.size === 0 && shortcutListening) {
      window.removeEventListener("keydown", onShortcutKey);
      shortcutListening = false;
    }
  };
}

export function CommandSearch({ context }: { context: ShellContext }) {
  const router = useRouter();
  const modifier = useShortcutModifier();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const people = usePeopleSearch(context, input, open && context.canSearchPeople);
  const items = flatItems(context.workspaces);
  const base = `/o/${context.orgSlug}`;
  const query = normalizeSearch(input);
  // Where focus goes back to on close. Radix only restores focus to a
  // DialogTrigger; this palette also opens from the keyboard shortcut.
  const returnFocus = useRef<HTMLElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const show = () => {
    const active = document.activeElement;
    returnFocus.current = active instanceof HTMLElement && active !== document.body ? active : null;
    setOpen(true);
  };

  const hide = () => {
    setOpen(false);
    setInput("");
  };

  // One listener for every mounted trigger. Only the visible trigger toggles.
  const latest = useRef({ open, show, hide });
  useEffect(() => {
    latest.current = { open, show, hide };
  });
  useEffect(() => {
    return bindShortcut({
      toggle: () => {
        const { open: isOpen, show: doShow, hide: doHide } = latest.current;
        if (isOpen) doHide();
        else doShow();
      },
      element: () => buttonRef.current,
    });
  }, []);

  const go = (href: string) => {
    returnFocus.current = null;
    setOpen(false);
    setInput("");
    router.push(href);
  };

  const label = context.canSearchPeople ? "Search people and pages" : "Go to a page";

  return (
    <>
      <Button
        ref={buttonRef}
        variant="ghost"
        onClick={show}
        aria-label={label}
        className="size-11 rounded-full text-[var(--glass-foreground)] hover:bg-[var(--glass-hover)] hover:text-[var(--glass-foreground)] lg:size-8"
      >
        <SearchIcon className="size-[18px]" aria-hidden />
        <span className="sr-only">
          {modifier} K
        </span>
      </Button>
      <CommandDialog
        open={open}
        onOpenChange={(next) => (next ? show() : hide())}
        onCloseAutoFocus={(event) => {
          const target = returnFocus.current;
          returnFocus.current = null;
          if (target?.isConnected) {
            event.preventDefault();
            target.focus();
          }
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
                  <div className="px-2 py-2 text-xs text-muted-foreground">
                    More people match. Type more of the name.
                  </div>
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
