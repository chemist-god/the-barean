import {
  ArrowRightIcon,
  BriefcaseIcon,
  IdCardIcon,
  KeyRoundIcon,
  NetworkIcon,
  UsersIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Badge } from "@/components/reui/badge";
import { PageBody } from "@/components/patterns/page-body";
import { Section } from "@/components/patterns/page-header";
import { EmptyState } from "@/components/patterns/states";
import { NAV_ICONS } from "@/components/shells/nav-icons";
import { pageTenant } from "@/components/shells/tenant-gate";
import { brandForSlug, fallbackBrand } from "@/config/tenants";
import { listAccess } from "@/features/access/api";
import { HomeHero } from "@/features/dashboard/components/home-hero";
import { SummaryCard, type SummaryValue } from "@/features/dashboard/components/summary-card";
import { unitTree } from "@/features/units/api";
import { countUnits } from "@/features/units/view-models";
import { flatItems, navigationFor } from "@/lib/nav-model";
import { can } from "@/server/shell-context";

export const metadata: Metadata = { title: "Home" };

export default async function HomePage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  const { caller, orgSlug } = result.tenant;
  const base = `/o/${orgSlug}`;
  const brand = brandForSlug(orgSlug) ?? fallbackBrand(caller.organization.name);

  // Stage A: only counts an allowed list endpoint can give. Stage B wires the
  // organization summary endpoint for people and pending registrations.
  const [units, access] = await Promise.all([
    can(caller, "unit.read") ? unitTree(false) : null,
    can(caller, "access.read") ? listAccess() : null,
  ]);
  const unitSummary: SummaryValue = !units
    ? { state: "forbidden" }
    : units.ok
      ? { state: "value", value: countUnits(units.data.items), context: "Active units, including sub-units" }
      : units.kind === "forbidden"
        ? { state: "forbidden" }
        : { state: "unavailable" };
  const accessSummary: SummaryValue = !access
    ? { state: "forbidden" }
    : access.ok
      ? {
          state: "value",
          value: access.data.items.filter((item) => item.status === "ACTIVE").length,
          context: "Active accounts with access",
        }
      : access.kind === "forbidden"
        ? { state: "forbidden" }
        : { state: "unavailable" };

  const shortcuts = flatItems(navigationFor(caller.grants)).filter((item) => item.path !== "");
  const showUnitLinks = can(caller, "unit.read");

  return (
    <PageBody>
      <div>
        <HomeHero brand={brand} organizationName={caller.organization.name} email={caller.email} />
        <div className="relative -mt-14 grid grid-cols-1 gap-4 px-3 sm:grid-cols-2 sm:px-5 xl:grid-cols-4">
          <SummaryCard
            label="People"
            icon={UsersIcon}
            summary={{ state: "pending", reason: "Counts arrive with the organization summary." }}
            href={can(caller, "person.read") ? `${base}/people` : undefined}
            linkLabel="Open people"
          />
          <SummaryCard
            label="Registrations awaiting approval"
            icon={IdCardIcon}
            summary={{ state: "pending", reason: "Arrives with the approval queue." }}
          />
          <SummaryCard
            label="Units"
            icon={NetworkIcon}
            summary={unitSummary}
            href={showUnitLinks ? `${base}/units` : undefined}
            linkLabel="Open units"
          />
          <SummaryCard
            label="Accounts"
            icon={KeyRoundIcon}
            summary={accessSummary}
            href={can(caller, "access.read") ? `${base}/admin/access` : undefined}
            linkLabel="Open access"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Section title="My responsibilities" description="Positions and functions you hold.">
          {caller.assignments.length === 0 ? (
            <EmptyState icon={BriefcaseIcon} title="You don't hold any responsibilities yet">
              When an administrator assigns you a position or function in a unit, it appears here.
            </EmptyState>
          ) : (
            <ul className="flex flex-col divide-y">
              {caller.assignments.map((assignment) => (
                <li key={assignment.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{assignment.title}</p>
                    <p className="truncate text-sm text-muted-foreground">{assignment.unitName}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge variant="primary-light">
                      {assignment.kind === "POSITION" ? "Position" : "Function"}
                    </Badge>
                    {showUnitLinks ? (
                      <Link
                        href={`${base}/units/${assignment.unitId}`}
                        className="rounded-md p-1 text-primary hover:bg-accent"
                      >
                        <ArrowRightIcon className="size-4" aria-hidden />
                        <span className="sr-only">Open {assignment.unitName}</span>
                      </Link>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Workspaces">
          {shortcuts.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Your account has no workspace access yet. Ask an administrator if you need it.
            </p>
          ) : (
            <ul className="flex flex-col gap-1">
              {shortcuts.map((item) => {
                const Icon = NAV_ICONS[item.icon];
                return (
                  <li key={item.key}>
                    <Link
                      href={`${base}${item.path}`}
                      className="flex items-center gap-3 rounded-lg px-2 py-2.5 text-sm hover:bg-accent"
                    >
                      <Icon className="size-4 text-primary" aria-hidden />
                      <span className="flex-1">{item.label}</span>
                      {item.pending ? <Badge variant="outline" size="sm">Soon</Badge> : null}
                      <ArrowRightIcon className="size-3.5 text-muted-foreground" aria-hidden />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Section>
      </div>
    </PageBody>
  );
}
