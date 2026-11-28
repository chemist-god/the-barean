import { ArrowRightIcon, KeyRoundIcon, ScrollTextIcon, ShieldCheckIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PageBody } from "@/components/patterns/page-body";
import { PageHeader } from "@/components/patterns/page-header";
import { ForbiddenState } from "@/components/patterns/states";
import { pageTenant } from "@/components/shells/tenant-gate";
import { organizationSummary } from "@/features/dashboard/api";
import { SummaryCard, type SummaryValue } from "@/features/dashboard/components/summary-card";
import { can } from "@/server/shell-context";

export const metadata: Metadata = { title: "Administration" };

export default async function AdminOverviewPage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  const { caller, orgSlug } = result.tenant;
  const base = `/o/${orgSlug}/admin`;
  // The overview is an administration screen. A unit-scoped or grantless
  // account must see the forbidden state, not empty figures.
  if (!can(caller, "access.read") && !can(caller, "access.grant") && !can(caller, "audit.read")) {
    return (
      <PageBody>
        <ForbiddenState />
      </PageBody>
    );
  }
  const summary = await organizationSummary();

  const count = (key: "active" | "invited" | "disabled", context: string): SummaryValue => {
    if (!summary.ok) return summary.kind === "forbidden" ? { state: "forbidden" } : { state: "unavailable" };
    const access = summary.data.access;
    return access === null ? { state: "forbidden" } : { state: "value", value: access[key], context };
  };

  return (
    <PageBody>
      <PageHeader
        title="Administration"
        description="Who can sign in, what they may do, and what changed."
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SummaryCard label="Active accounts" icon={KeyRoundIcon} summary={count("active", "Can sign in now")} />
        <SummaryCard label="Open invitations" icon={KeyRoundIcon} summary={count("invited", "Not yet accepted")} />
        <SummaryCard label="Disabled accounts" icon={KeyRoundIcon} summary={count("disabled", "Cannot sign in")} />
      </div>
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {[
          {
            show: can(caller, "access.read") || can(caller, "access.grant"),
            href: `${base}/access`,
            icon: KeyRoundIcon,
            title: "Access & invitations",
            text: "Invite people, link accounts to person records, grant and revoke actions.",
          },
          {
            show: can(caller, "access.read") || can(caller, "access.grant"),
            href: `${base}/roles`,
            icon: ShieldCheckIcon,
            title: "Roles",
            text: "Role presets: named bundles of actions, applied as ordinary grants.",
          },
          {
            show: can(caller, "audit.read"),
            href: `${base}/audit`,
            icon: ScrollTextIcon,
            title: "Audit log",
            text: "Every write, sign-in and denial in this organization, kept for 120 days.",
          },
        ]
          .filter((item) => item.show)
          .map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className="flex h-full flex-col gap-2 rounded-xl border bg-card p-5 transition-colors hover:border-primary/40 hover:bg-accent/50"
              >
                <item.icon className="size-5 text-primary" aria-hidden />
                <span className="flex items-center gap-1 font-heading font-semibold">
                  {item.title} <ArrowRightIcon className="size-3.5" aria-hidden />
                </span>
                <span className="text-sm text-muted-foreground">{item.text}</span>
              </Link>
            </li>
          ))}
      </ul>
    </PageBody>
  );
}
