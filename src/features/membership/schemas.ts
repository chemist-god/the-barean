import { z } from "zod";

export const membershipStatusSchema = z.enum(["PENDING", "ACTIVE", "INACTIVE"]);

/** Mirrors `membershipResponse` in the API. */
export const membershipSchema = z.object({
  id: z.uuid(),
  personId: z.uuid(),
  status: membershipStatusSchema,
  memberCode: z.string().nullable(),
  startedAt: z.iso.datetime(),
  approvedAt: z.iso.datetime().nullable(),
  endedAt: z.iso.datetime().nullable(),
});

export const membershipHistorySchema = z.object({
  items: z.array(membershipSchema),
});

export type Membership = z.infer<typeof membershipSchema>;
export type MembershipStatus = z.infer<typeof membershipStatusSchema>;

/** Mirrors `membershipPageResponse` (GET /api/v1/memberships). Newest first. */
export const membershipPageSchema = z.object({
  items: z.array(membershipSchema.extend({ fullName: z.string().nullable() })),
  nextCursor: z.string().nullable(),
  namesIncluded: z.boolean(),
});

export type MembershipPage = z.infer<typeof membershipPageSchema>;
export type ListedMembership = MembershipPage["items"][number];

export function parseMembershipStatus(value: unknown): MembershipStatus {
  const parsed = membershipStatusSchema.safeParse(typeof value === "string" ? value.toUpperCase() : value);
  return parsed.success ? parsed.data : "PENDING";
}

export function membershipsPath(query: { status: MembershipStatus; cursor?: string; limit?: number }): string {
  const params = new URLSearchParams({ status: query.status, limit: String(query.limit ?? 25) });
  if (query.cursor) params.set("cursor", query.cursor);
  return `/api/v1/memberships?${params.toString()}`;
}
