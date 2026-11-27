import { ShieldCheckIcon } from "lucide-react";
import type { Metadata } from "next";

import { PageBody } from "@/components/patterns/page-body";
import { PageHeader, Section } from "@/components/patterns/page-header";
import { NotAvailable } from "@/components/patterns/states";
import { pageTenant } from "@/components/shells/tenant-gate";

export const metadata: Metadata = { title: "Roles" };

/** Lock v0.2 §4 presets, in display order. Action lists come from the backend catalogue (Stage B). */
const PRESETS = [
  { name: "Organization administrator", intent: "Every organization action." },
  { name: "Membership officer", intent: "People read and create, and the membership lifecycle." },
  { name: "People clerk", intent: "People read and create." },
  {
    name: "Auditor",
    intent: "Read-only: people, membership, units, participation, responsibilities, access, audit.",
  },
];

/**
 * Stage B seam: applying a preset needs the presets API. The layout is here;
 * no action list or apply button is invented before the contract exists.
 */
export default async function RolesPage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;

  return (
    <PageBody>
      <PageHeader
        title="Roles"
        description="Role presets are named bundles of actions. Applying one creates ordinary grants; a role name never authorizes anything by itself."
      />
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {PRESETS.map((preset) => (
          <li key={preset.name} className="flex gap-3 rounded-xl border bg-card p-5">
            <ShieldCheckIcon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
            <div>
              <p className="font-heading font-semibold">{preset.name}</p>
              <p className="text-sm text-muted-foreground">{preset.intent}</p>
            </div>
          </li>
        ))}
      </ul>
      <Section title="Apply a preset">
        <NotAvailable title="Arriving with the presets API">
          Until then, give actions one at a time from an account&apos;s page in Access &amp; invitations.
        </NotAvailable>
      </Section>
    </PageBody>
  );
}
