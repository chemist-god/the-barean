import { redirect } from "next/navigation";

/**
 * Memberships moved into the Membership workspace: the approval queue is
 * Approvals, active and ended members are directory filters.
 */
export default async function MembershipsRedirect({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<{ status?: string | string[] }>;
}) {
  const { orgSlug } = await params;
  const raw = (await searchParams).status;
  const status = (Array.isArray(raw) ? raw[0] : raw)?.toLowerCase();
  const base = `/o/${encodeURIComponent(orgSlug)}/membership`;
  if (status === "active") redirect(`${base}/directory?membership=ACTIVE`);
  if (status === "inactive") redirect(`${base}/directory?membership=INACTIVE`);
  redirect(`${base}/approvals`);
}
