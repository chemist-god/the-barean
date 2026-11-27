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
import { organizationSummary } from "@/features/dashboard/api";
import type { OrganizationSummary } from "@/features/dashboard/schemas";
import { HomeHero } from "@/features/dashboard/components/home-hero";
import { SummaryCard, type SummaryValue } from "@/features/dashboard/components/summary-card";
import { formatCount } from "@/lib/format";
import { flatItems, navigationFor } from "@/lib/nav-model";
import { can } from "@/server/shell-context";

export const metadata: Metadata = { title: "Home" };

export default async function HomePage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  const { caller, orgSlug } = result.tenant;
  const base = `/o/${orgSlug}`;
  const brand = brandForSlug(orgSlug) ?? fallbackBrand(caller.organization.name);

  // One summary call; a null section is hidden from this caller (never 0).
  // 403 means no figure is visible at all: the cards are left out.
  const summary = await organizationSummary();
  const figure = <T,>(
    pick: (data: OrganizationSummary) => T | null,
    toValue: (section: T) => SummaryValue,
  ): SummaryValue => {
    if (!summary.ok) return summary.kind === "forbidden" ? { state: "forbidden" } : { state: "unavailable" };
    const section = pick(summary.data);
    return section === null ? { state: "forbidden" } : toValue(section);
  };
  const showCards = summary.ok || summary.kind !== "forbidden";

  const shortcuts = flatItems(navigationFor(caller.grants)).filter((item) => item.path !== "");
  const showUnitLinks = can(caller, "unit.read");

  return (
    <PageBody>
      <div>
        <HomeHero brand={brand} organizationName={caller.organization.name} email={caller.email} />
        {showCards ? (
          <div className="relative -mt-14 grid grid-cols-1 gap-4 px-3 sm:grid-cols-2 sm:px-5 xl:grid-cols-4">
            <SummaryCard
              label="People"
              icon={UsersIcon}
              summary={figure((d) => d.people, (p) => ({ state: "value", value: p.total, context: "People recorded" }))}
              href={can(caller, "person.read") ? `${base}/people` : undefined}
              linkLabel="Open people"
            />
            <SummaryCard
              label="Registrations awaiting approval"
              icon={IdCardIcon}
              summary={figure((d) => d.memberships, (m) => ({
                state: "value",
                value: m.pending,
                context: `${formatCount(m.active)} active members`,
              }))}
              href={can(caller, "membership.read") ? `${base}/memberships` : undefined}
              linkLabel="Review registrations"
            />
            <SummaryCard
              label="Units"
              icon={NetworkIcon}
              summary={figure((d) => d.units, (u) => ({
                state: "value",
                value: u.active,
                context: `Active units · ${formatCount(u.archived)} archived`,
              }))}
              href={showUnitLinks ? `${base}/units` : undefined}
              linkLabel="Open units"
            />
            <SummaryCard
              label="Accounts"
              icon={KeyRoundIcon}
              summary={figure((d) => d.access, (a) => ({
                state: "value",
                value: a.active,
                context: `Active · ${formatCount(a.invited)} invited`,
              }))}
              href={can(caller, "access.read") ? `${base}/admin/access` : undefined}
              linkLabel="Open access"
            />
          </div>
        ) : (
          <div className="h-4" aria-hidden />
        )}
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
