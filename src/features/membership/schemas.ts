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
