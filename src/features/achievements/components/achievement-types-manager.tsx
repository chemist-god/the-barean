"use client";

import { ArchiveIcon, MoreHorizontalIcon, PencilIcon, PlusIcon } from "lucide-react";
import { useId, useRef, useState } from "react";

import { ConfirmDialog } from "@/components/patterns/confirm-dialog";
import { FormError } from "@/components/patterns/form-error";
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
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import type { ActionFailure } from "@/lib/action-result";

import { archiveAchievementTypeAction, changeAchievementTypeAction, defineAchievementTypeAction } from "../actions";
import type { AchievementType, AchievementTypeInput } from "../schemas";

export function AchievementTypesManager({ orgSlug, types }: { orgSlug: string; types: AchievementType[] }) {
  const [editing, setEditing] = useState<AchievementType | "new" | null>(null);
  const [archiving, setArchiving] = useState<AchievementType | null>(null);
  const handle = useActionHandler();
  const active = types.filter((t) => t.status === "ACTIVE");
  const archived = types.filter((t) => t.status === "ARCHIVED");
  const categories = [...new Set(active.map((t) => t.category ?? ""))].sort((a, b) =>
    a === "" ? 1 : b === "" ? -1 : a.localeCompare(b),
  );
  const knownCategories = [...new Set(types.map((t) => t.category).filter((c): c is string => !!c))].sort();

  const row = (t: AchievementType) => (
    <li key={t.id} className="flex items-start gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="font-medium">{t.name}</p>
        {t.description ? <p className="text-[13px] text-pretty text-muted-foreground">{t.description}</p> : null}
      </div>
      {t.status === "ARCHIVED" ? (
        <StatusBadge kind="catalogue" status="ARCHIVED" />
      ) : (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" className="size-8" aria-label={`Actions for ${t.name}`}>
              <MoreHorizontalIcon aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-40">
            <DropdownMenuItem className="min-h-9" onSelect={() => setTimeout(() => setEditing(t), 0)}>
              <PencilIcon aria-hidden /> Edit
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" className="min-h-9" onSelect={() => setTimeout(() => setArchiving(t), 0)}>
              <ArchiveIcon aria-hidden /> Archive
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </li>
  );

  return (
    <section aria-labelledby="achievement-types" className="max-w-4xl overflow-hidden rounded-[14px] border bg-card">
      <header className="flex flex-col gap-3 border-b px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="achievement-types" className="font-heading text-base leading-6 font-semibold">
            Achievements
          </h2>
          <p className="text-[13px] text-pretty text-muted-foreground">
            Milestones your church records for a person, such as baptism or a completed class.
          </p>
        </div>
        <Button size="sm" className="self-start sm:self-auto" onClick={() => setEditing("new")}>
          <PlusIcon aria-hidden /> New achievement
        </Button>
      </header>
      {active.length === 0 ? (
        <p className="px-4 py-6 text-sm text-muted-foreground">No achievements yet. Add the first milestone your church records.</p>
      ) : (
        categories.map((category) => (
          <div key={category || "none"} className="border-b last:border-b-0">
            <h3 className="bg-muted/30 px-4 py-2 text-xs font-medium text-muted-foreground">{category || "No category"}</h3>
            <ul className="divide-y">{active.filter((t) => (t.category ?? "") === category).map(row)}</ul>
          </div>
        ))
      )}
      {archived.length > 0 ? (
        <details className="border-t">
          <summary className="cursor-pointer px-4 py-3 text-sm font-medium text-muted-foreground">Archived ({archived.length})</summary>
          <ul className="divide-y border-t">{archived.map(row)}</ul>
        </details>
      ) : null}

      {editing ? (
        <AchievementTypeDialog
          orgSlug={orgSlug}
          type={editing === "new" ? null : editing}
          categories={knownCategories}
          onClose={() => setEditing(null)}
        />
      ) : null}
      {archiving ? (
        <ConfirmDialog
          open
          onOpenChange={(next) => !next && setArchiving(null)}
          title={`Archive “${archiving.name}”?`}
          description={<>It can no longer be recorded for anyone. People who already have it keep it.</>}
          confirmLabel="Archive"
          destructive
          onConfirm={() => handle(() => archiveAchievementTypeAction(orgSlug, archiving.id), "Achievement archived.")}
        />
      ) : null}
    </section>
  );
}

function AchievementTypeDialog({
  orgSlug,
  type,
  categories,
  onClose,
}: {
  orgSlug: string;
  type: AchievementType | null;
  categories: string[];
  onClose: () => void;
}) {
  const id = useId();
  const [form, setForm] = useState<AchievementTypeInput>(
    type ? { name: type.name, description: type.description, category: type.category } : { name: "", description: null, category: null },
  );
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<ActionFailure | null>(null);
  const key = useRef(newIdempotencyKey());
  const handle = useActionHandler();
  const set = <K extends keyof AchievementTypeInput>(k: K, v: AchievementTypeInput[K]) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <Dialog open onOpenChange={(next) => !next && !pending && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{type ? "Edit achievement" : "New achievement"}</DialogTitle>
          <DialogDescription>Renaming changes how it reads everywhere, including on past records.</DialogDescription>
        </DialogHeader>
        {failure ? <FormError message={failure.message} correlationId={failure.correlationId} /> : null}
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-name`} className="text-sm font-medium">
              Name
            </label>
            <Input id={`${id}-name`} value={form.name} maxLength={80} placeholder="e.g. Water baptism" onChange={(e) => set("name", e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-category`} className="text-sm font-medium">
              Category <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <Input
              id={`${id}-category`}
              value={form.category ?? ""}
              maxLength={60}
              list={`${id}-categories`}
              placeholder="e.g. Sacraments"
              onChange={(e) => set("category", e.target.value || null)}
            />
            <datalist id={`${id}-categories`}>
              {categories.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-description`} className="text-sm font-medium">
              Description <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <Textarea id={`${id}-description`} value={form.description ?? ""} maxLength={300} rows={2} onChange={(e) => set("description", e.target.value || null)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button
            disabled={!form.name.trim() || pending}
            onClick={async () => {
              setPending(true);
              setFailure(null);
              const result = await handle(
                () => (type ? changeAchievementTypeAction(orgSlug, type.id, form) : defineAchievementTypeAction(orgSlug, form, key.current)),
                type ? "Achievement saved." : "Achievement added.",
              );
              setPending(false);
              if (result.ok) onClose();
              else setFailure(result);
            }}
          >
            {pending ? <Spinner /> : null}
            {type ? "Save" : "Add achievement"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
