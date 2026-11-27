import { z } from "zod";

/** Mirrors `grantResponse` in the API. */
export const grantSchema = z.object({
  id: z.uuid(),
  action: z.string(),
  unitId: z.uuid().nullable(),
  source: z.enum(["DIRECT", "RESPONSIBILITY"]),
  sourceAssignmentId: z.uuid().nullable(),
  grantedAt: z.iso.datetime(),
  grantedByUserId: z.uuid().nullable(),
  revokedAt: z.iso.datetime().nullable(),
});

export const accessStatusSchema = z.enum(["INVITED", "ACTIVE", "DISABLED"]);

/** Mirrors `accessResponse` in the API. */
export const accessSchema = z.object({
  id: z.uuid(),
  userId: z.uuid(),
  email: z.string(),
  status: accessStatusSchema,
  personId: z.uuid().nullable(),
  createdAt: z.iso.datetime(),
  grants: z.array(grantSchema),
});

export const accessListSchema = z.object({ items: z.array(accessSchema) });

/** Mirrors `invitationResponse`. The token is shown once and never stored here. */
export const invitationSchema = z.object({
  accessId: z.uuid(),
  email: z.string(),
  status: z.literal("INVITED"),
  invitationToken: z.string().min(16).max(200),
  invitationExpiresAt: z.iso.datetime(),
});

export type Grant = z.infer<typeof grantSchema>;
export type Access = z.infer<typeof accessSchema>;
export type AccessStatus = z.infer<typeof accessStatusSchema>;
export type Invitation = z.infer<typeof invitationSchema>;

export const invitationInputSchema = z.object({
  email: z.email("Enter a valid email address.").max(320),
});
