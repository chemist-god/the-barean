import type { Metadata } from "next";

import { pageTenant } from "@/components/shells/tenant-gate";
import { ReportView } from "@/features/membership-insights/components/report-view";

export const metadata: Metadata = { title: "Report" };

export default async function ReportPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string; key: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  const { caller, orgSlug } = result.tenant;
  return (
    <ReportView caller={caller} orgSlug={orgSlug} base={`/o/${orgSlug}/membership/reports`} reportKey={(await params).key} query={await searchParams} />
  );
}
