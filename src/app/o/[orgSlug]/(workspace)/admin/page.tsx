import { ArrowRightIcon, KeyRoundIcon, ScrollTextIcon, ShieldCheckIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PageBody } from "@/components/patterns/page-body";
import { PageHeader } from "@/components/patterns/page-header";
import { pageTenant } from "@/components/shells/tenant-gate";
import { listAccess } from "@/features/access/api";
import { SummaryCard, type SummaryValue } from "@/features/dashboard/components/summary-card";
import { can } from "@/server/shell-context";

export const metadata: Metadata = { title: "Administration" };

export default async function AdminOverviewPage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  const { caller, orgSlug } = result.tenant;
  const base = `/o/${orgSlug}/admin`;
  const access = can(caller, "access.read") ? await listAccess() : null;

  const count = (status: "ACTIVE" | "INVITED" | "DISABLED", context: string): SummaryValue =>
    !access
      ? { state: "forbidden" }
      : access.ok
        ? { state: "value", value: access.data.items.filter((a) => a.status === status).length, context }
        : access.kind === "forbidden"
          ? { state: "forbidden" }
          : { state: "unavailable" };

  return (
    <PageBody>
      <PageHeader
        title="Administration"
        description="Who can sign in, what they may do, and what changed."
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SummaryCard label="Active accounts" icon={KeyRoundIcon} summary={count("ACTIVE", "Can sign in now")} />
        <SummaryCard label="Open invitations" icon={KeyRoundIcon} summary={count("INVITED", "Not yet accepted")} />
        <SummaryCard label="Disabled accounts" icon={KeyRoundIcon} summary={count("DISABLED", "Cannot sign in")} />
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
            show: can(caller, "access.grant"),
            href: `${base}/roles`,
            icon: ShieldCheckIcon,
            title: "Roles",
            text: "Apply role presets as ordinary grants. Arriving with the presets API.",
          },
          {
            show: can(caller, "audit.read"),
            href: `${base}/audit`,
            icon: ScrollTextIcon,
            title: "Audit log",
            text: "Every write, sign-in and denial for this organization. Arriving with the audit API.",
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
