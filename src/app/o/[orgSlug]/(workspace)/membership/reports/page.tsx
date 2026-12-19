import type { Metadata } from "next";

import { pageTenant } from "@/components/shells/tenant-gate";
import { ReportCatalogue } from "@/features/membership-insights/components/report-catalogue";

export const metadata: Metadata = { title: "Reports" };

export default async function ReportsPage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  return <ReportCatalogue base={`/o/${result.tenant.orgSlug}/membership/reports`} />;
}
