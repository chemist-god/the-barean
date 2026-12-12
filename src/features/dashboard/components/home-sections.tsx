import { BriefcaseIcon, ChevronRightIcon, PlusIcon } from "lucide-react";
import Link from "next/link";

import { Section } from "@/components/patterns/page-header";
import { NAV_ICONS } from "@/components/shells/nav-icons";
import type { CallerAssignment } from "@/features/identity/schemas";
import type { Workspace } from "@/lib/nav-model";

const rowClass =
  "flex min-h-11 items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium transition-colors duration-150 hover:bg-accent lg:min-h-9";

export function ResponsibilitiesPanel({
  assignments,
  unitHref,
}: {
  assignments: readonly CallerAssignment[];
  unitHref: (unitId: string) => string | null;
}) {
  return (
    <Section
      title="My responsibilities"
      className="rounded-[14px]"
      contentClassName={assignments.length === 0 ? "px-4 py-8" : "px-4 py-1"}
    >
      {assignments.length === 0 ? (
        <div className="flex flex-col items-center gap-1.5 text-center" role="status">
          <BriefcaseIcon className="size-4 text-muted-foreground" aria-hidden />
          <p className="text-sm font-medium">No responsibilities assigned yet.</p>
          <p className="max-w-sm text-[13px] leading-5 text-muted-foreground">
            Assigned positions and duties will appear here.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col">
          {assignments.map((assignment) => {
            const href = unitHref(assignment.unitId);
            const kind = assignment.kind === "POSITION" ? "Position" : "Function";
            return (
              <li key={assignment.id} className="flex min-w-0 items-center gap-3 border-b py-3 last:border-b-0">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{assignment.title}</p>
                  <p className="truncate text-[13px] leading-5 text-muted-foreground">
                    {kind} in{" "}
                    {href ? (
                      <Link href={href} className="underline-offset-2 hover:underline">
                        {assignment.unitName}
                      </Link>
                    ) : (
                      assignment.unitName
                    )}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Section>
  );
}

export function QuickLinksPanel({
  workspaces,
  base,
  addPersonHref,
}: {
  workspaces: readonly Workspace[];
  base: string;
  addPersonHref?: string;
}) {
  const groups = workspaces
    .map((workspace) => ({
      key: workspace.key,
      label: workspace.label,
      items: workspace.groups.flatMap((group) => group.items).filter((item) => item.path !== ""),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <Section title="Quick links" className="rounded-[14px]" contentClassName="px-2 py-2">
      {groups.length === 0 && !addPersonHref ? (
        <p className="px-2 py-3 text-sm text-muted-foreground">
          Your account has no workspace access yet. Ask an administrator if you need it.
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          {addPersonHref ? (
            <Link href={addPersonHref} className={rowClass}>
              <PlusIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              <span className="min-w-0 flex-1">Add person</span>
              <ChevronRightIcon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
            </Link>
          ) : null}
          {groups.map((group) => (
            <div key={group.key}>
              <p className="px-2.5 pt-1 pb-1 text-[11px] font-medium tracking-wide text-muted-foreground">
                {group.label}
              </p>
              <ul className="flex flex-col">
                {group.items.map((item) => {
                  const Icon = NAV_ICONS[item.icon];
                  return (
                    <li key={item.key}>
                      <Link href={`${base}${item.path}`} className={rowClass}>
                        <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                        <span className="min-w-0 flex-1">{item.label}</span>
                        <ChevronRightIcon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </Section>
  );
}
