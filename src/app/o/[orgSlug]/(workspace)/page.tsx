import { IdCardIcon, KeyRoundIcon, NetworkIcon, UsersIcon } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";

import { brandForSlug, type BrandImage } from "@/config/tenants";
import { pageTenant } from "@/components/shells/tenant-gate";
import { organizationSummary } from "@/features/dashboard/api";
import { QuickLinksPanel, ResponsibilitiesPanel } from "@/features/dashboard/components/home-sections";
import { RegistrationNotice } from "@/features/dashboard/components/registration-notice";
import { SummaryCard, type SummaryValue } from "@/features/dashboard/components/summary-card";
import type { OrganizationSummary } from "@/features/dashboard/schemas";
import { formatCount } from "@/lib/format";
import { navigationFor } from "@/lib/nav-model";
import { can } from "@/server/shell-context";

export const metadata: Metadata = { title: "Home" };

function phrase(count: number, singular: string, plural: string): string {
  return `${formatCount(count)} ${count === 1 ? singular : plural}`;
}

function OrganizationHero({ hero }: { hero: BrandImage | null }) {
  return (
    <div className="relative h-[230px] w-full min-[360px]:h-[250px] sm:h-[280px] md:h-[320px] lg:h-[376px]">
      {hero ? (
        <Image
          src={hero.src}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-[center_70%]"
        />
      ) : (
        <div className="absolute inset-0 bg-brand-canvas" aria-hidden />
      )}
      <div className="hero-fade pointer-events-none absolute inset-0" aria-hidden />
    </div>
  );
}

export default async function HomePage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  const { caller, orgSlug } = result.tenant;
  const base = `/o/${orgSlug}`;
  const hero = brandForSlug(orgSlug)?.hero ?? null;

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
  const memberships = summary.ok ? summary.data.memberships : null;
  const pendingSummary = figure((data) => data.memberships, (membership) => ({
    state: "value",
    value: membership.pending,
    context:
      membership.pending === 0
        ? "No registrations waiting"
        : membership.pending === 1
          ? "1 registration to review"
          : "Registrations to review",
  }));
  const canReview = can(caller, "membership.read");
  const pendingCount =
    pendingSummary.state === "value" && pendingSummary.value > 0 && canReview ? pendingSummary.value : null;
  const addPerson =
    can(caller, "person.create") && can(caller, "person.read") ? `${base}/people/new` : undefined;

  return (
    <div className="relative">
      <OrganizationHero hero={hero} />
      <div className="relative z-10 -mt-9 px-4 pb-8 sm:-mt-10 lg:-mt-16 lg:pr-6 lg:pb-10 lg:pl-[84px]">
        <div className="mx-auto flex w-full min-w-0 max-w-[1520px] flex-col gap-5 lg:gap-6">
          {showCards ? (
            <div className="@container min-w-0">
              <ul className="grid grid-cols-2 gap-3 @max-[17rem]:grid-cols-1 lg:grid-cols-4 lg:gap-6">
                <li className="min-w-0">
                  <SummaryCard
                    label="People"
                    icon={UsersIcon}
                    summary={figure((data) => data.people, (people) => ({
                      state: "value",
                      value: people.total,
                      context: memberships ? phrase(memberships.active, "active member", "active members") : "",
                    }))}
                    href={can(caller, "person.read") ? `${base}/people` : undefined}
                    action="View people"
                  />
                </li>
                <li className="min-w-0">
                  <SummaryCard
                    label="Pending approvals"
                    icon={IdCardIcon}
                    summary={pendingSummary}
                    href={canReview ? `${base}/memberships` : undefined}
                    action="Review registrations"
                    signal={pendingSummary.state === "value" && pendingSummary.value > 0}
                  />
                </li>
                <li className="min-w-0">
                  <SummaryCard
                    label="Active units"
                    icon={NetworkIcon}
                    summary={figure((data) => data.units, (units) => ({
                      state: "value",
                      value: units.active,
                      context:
                        units.archived === 0 ? "None archived" : phrase(units.archived, "archived", "archived"),
                    }))}
                    href={can(caller, "unit.read") ? `${base}/units` : undefined}
                    action="View units"
                  />
                </li>
                <li className="min-w-0">
                  <SummaryCard
                    label="Active accounts"
                    icon={KeyRoundIcon}
                    summary={figure((data) => data.access, (access) => ({
                      state: "value",
                      value: access.active,
                      context:
                        access.invited === 0
                          ? "No invitations pending"
                          : phrase(access.invited, "invitation pending", "invitations pending"),
                    }))}
                    href={can(caller, "access.read") ? `${base}/admin/access` : undefined}
                    action="Manage access"
                  />
                </li>
              </ul>
            </div>
          ) : null}

          {pendingCount !== null ? <RegistrationNotice count={pendingCount} href={`${base}/memberships`} /> : null}

          <h1 className="text-base leading-6 font-semibold tracking-tight">{caller.organization.name}</h1>

          <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,0.3fr)_minmax(0,0.7fr)] lg:gap-6">
            <QuickLinksPanel
              workspaces={navigationFor(caller.grants)}
              base={base}
              addPersonHref={addPerson}
            />
            <ResponsibilitiesPanel
              assignments={caller.assignments}
              unitHref={(unitId) => (can(caller, "unit.read") ? `${base}/units/${unitId}` : null)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
