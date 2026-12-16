"use client";

import { BookmarkIcon, BookmarkPlusIcon, MoreHorizontalIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/patterns/confirm-dialog";
import { handleFailure, newIdempotencyKey } from "@/components/patterns/use-server-action";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Spinner } from "@/components/ui/spinner";
import type { ActionResult } from "@/lib/action-result";
import { cn } from "@/lib/utils";

import { archiveViewAction, renameViewAction, saveViewAction } from "../actions";
import { filtersQuery, type DirectoryFilters, type SavedView } from "../schemas";

/**
 * The signed-in user's own saved directory views: one tap applies a view,
 * the current filters can be saved under a name. Private to their owner.
 */
export function SavedViews({
  orgSlug,
  views,
  current,
  currentSearch,
  onApply,
}: {
  orgSlug: string;
  views: SavedView[];
  current: DirectoryFilters;
  currentSearch: string | undefined;
  onApply: (filters: DirectoryFilters) => void;
}) {
  const router = useRouter();
  const currentKey = filtersQuery({ ...current, search: currentSearch });
  const activeId = views.find((v) => filtersQuery(v.filters) === currentKey)?.id ?? null;
  const [renaming, setRenaming] = useState<SavedView | null>(null);
  const [removing, setRemoving] = useState<SavedView | null>(null);

  return (
    <div className="flex items-center gap-2">
      <div
        className="-mx-4 flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden"
        role={views.length > 0 ? "list" : undefined}
        aria-label={views.length > 0 ? "Saved views" : undefined}
      >
        {views.length === 0 ? (
          <span className="text-[13px] whitespace-nowrap text-muted-foreground">
            Save a set of filters to come back to it in one tap.
          </span>
        ) : null}
        {views.map((view) => {
          const active = view.id === activeId;
          return (
            <div
              role="listitem"
              key={view.id}
              className={cn(
                "inline-flex h-9 shrink-0 items-center rounded-full border text-[13px] font-medium transition-colors",
                active ? "border-foreground bg-foreground text-background" : "bg-card text-foreground hover:bg-muted",
              )}
            >
              <button
                type="button"
                onClick={() => onApply(view.filters)}
                aria-pressed={active}
                className="inline-flex h-full items-center gap-1.5 rounded-full pr-1 pl-3 outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <BookmarkIcon className="size-3.5" aria-hidden />
                <span className="max-w-[12rem] truncate">{view.name}</span>
              </button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label={`Options for ${view.name}`}
                    className={cn(
                      "mr-1 flex size-7 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      active ? "hover:bg-background/15" : "text-muted-foreground hover:bg-background",
                    )}
                  >
                    <MoreHorizontalIcon className="size-4" aria-hidden />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                  <DropdownMenuItem onSelect={() => setRenaming(view)}>Rename</DropdownMenuItem>
                  <DropdownMenuItem variant="destructive" onSelect={() => setRemoving(view)}>
                    Remove
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        })}
      </div>
      <SaveViewButton
        orgSlug={orgSlug}
        filters={{ ...current, ...(currentSearch ? { search: currentSearch } : {}) }}
        disabled={activeId !== null || views.length >= 25}
        onSaved={() => router.refresh()}
      />
      {renaming ? (
        <NamePopoverDialog
          key={renaming.id}
          title="Rename view"
          initial={renaming.name}
          onClose={() => setRenaming(null)}
          onSubmit={async (name) => {
            const result = await renameViewAction(orgSlug, renaming.id, name);
            if (result.ok) {
              toast.success("View renamed.");
              router.refresh();
            } else handleFailure(result, router.refresh);
            return result;
          }}
        />
      ) : null}
      {removing ? (
        <ConfirmDialog
          open
          onOpenChange={(open) => !open && setRemoving(null)}
          title={`Remove “${removing.name}”?`}
          description={<p>The view is removed from your list. People and their records are not affected.</p>}
          confirmLabel="Remove view"
          destructive
          onConfirm={async () => {
            const result = await archiveViewAction(orgSlug, removing.id);
            if (result.ok) {
              toast.success("View removed.");
              setRemoving(null);
              router.refresh();
            }
            return result;
          }}
        />
      ) : null}
    </div>
  );
}

function SaveViewButton({
  orgSlug,
  filters,
  disabled,
  onSaved,
}: {
  orgSlug: string;
  filters: DirectoryFilters;
  disabled: boolean;
  onSaved: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const key = useRef(newIdempotencyKey());
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setError(null);
      }}
    >
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="h-9 shrink-0 rounded-full" disabled={disabled}>
          <BookmarkPlusIcon aria-hidden />
          <span className="max-sm:sr-only">Save view</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72">
        <form
          className="flex flex-col gap-3"
          onSubmit={async (event) => {
            event.preventDefault();
            setPending(true);
            setError(null);
            const result = await saveViewAction(orgSlug, name, filters, key.current);
            setPending(false);
            if (result.ok) {
              key.current = newIdempotencyKey();
              toast.success(`Saved “${result.data.name}”.`);
              setName("");
              setOpen(false);
              onSaved();
            } else {
              setError(result.fieldErrors?.name ?? result.message);
              handleFailure(result, () => undefined);
            }
          }}
        >
          <label htmlFor="view-name" className="text-sm font-medium">
            Name this view
          </label>
          <Input
            id="view-name"
            value={name}
            maxLength={80}
            onChange={(e) => setName(e.target.value)}
            placeholder="Active deacons"
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={error ? "view-name-error" : "view-name-help"}
            autoFocus
          />
          {error ? (
            <p id="view-name-error" className="text-[13px] text-destructive">
              {error}
            </p>
          ) : (
            <p id="view-name-help" className="text-[13px] text-muted-foreground">
              Saves the current filters and search. Only you see your views.
            </p>
          )}
          <Button type="submit" disabled={pending || name.trim().length === 0}>
            {pending ? <Spinner /> : null}
            Save view
          </Button>
        </form>
      </PopoverContent>
    </Popover>
  );
}

function NamePopoverDialog({
  title,
  initial,
  onClose,
  onSubmit,
}: {
  title: string;
  initial: string;
  onClose: () => void;
  onSubmit: (name: string) => Promise<ActionResult<unknown>>;
}) {
  const [name, setName] = useState(initial);
  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={title}
      description={
        <div className="pt-1">
          <label htmlFor="rename-view" className="sr-only">
            Name
          </label>
          <Input id="rename-view" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
        </div>
      }
      confirmLabel="Rename"
      onConfirm={async () => {
        const result = await onSubmit(name);
        if (result.ok) onClose();
        return result;
      }}
    />
  );
}
