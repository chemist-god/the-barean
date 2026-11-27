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

/** Mirrors `rolePresetsResponse`. Keys are code-owned in the backend catalogue. */
export const presetSchema = z.object({
  key: z.string().regex(/^[A-Z_]{1,64}$/),
  label: z.string(),
  description: z.string(),
  actions: z.array(z.string()),
});
export const presetListSchema = z.object({ items: z.array(presetSchema) });

/** POST /access/{id}/presets result: all-or-nothing, ordinary grants. */
export const presetResultSchema = z.object({
  access: accessSchema,
  preset: z.string(),
  grantedCount: z.number().int(),
  skippedCount: z.number().int(),
  grantedActions: z.array(z.string()),
  skippedActions: z.array(z.string()),
});

export type Preset = z.infer<typeof presetSchema>;
export type PresetResult = z.infer<typeof presetResultSchema>;

/** Accounts whose live, organization-wide grants cover every action of a preset. */
export function holdersOfPreset(preset: Preset, accounts: readonly Access[]): Access[] {
  return accounts.filter((account) => {
    const held = new Set(
      account.grants.filter((g) => g.revokedAt === null && g.unitId === null).map((g) => g.action),
    );
    return preset.actions.length > 0 && preset.actions.every((action) => held.has(action));
  });
}

/** Actions a preset would add for this account (organization-wide, not yet held). */
export function presetGrantsToCreate(preset: Preset, account: Access): string[] {
  const held = new Set(
    account.grants.filter((g) => g.revokedAt === null && g.unitId === null).map((g) => g.action),
  );
  return preset.actions.filter((action) => !held.has(action));
}
