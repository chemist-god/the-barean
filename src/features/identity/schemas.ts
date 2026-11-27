import { z } from "zod";

/** Login and refresh body. Mirrors `tokensResponse` in the API. */
export const tokenPairSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  tokenType: z.literal("Bearer"),
  expiresAt: z.iso.datetime(),
});

export const grantSourceSchema = z.enum(["DIRECT", "RESPONSIBILITY"]);
export const definitionKindSchema = z.enum(["POSITION", "FUNCTION"]);

/** `GET /api/v1/auth/me`. Mirrors `meResponse` in the API. */
export const callerSchema = z.object({
  userId: z.uuid(),
  email: z.string(),
  sessionId: z.uuid(),
  personId: z.uuid().nullable(),
  organization: z.object({
    id: z.uuid(),
    slug: z.string(),
    name: z.string(),
  }),
  grants: z.array(
    z.object({
      action: z.string(),
      unitId: z.uuid().nullable(),
      source: grantSourceSchema,
    }),
  ),
  assignments: z.array(
    z.object({
      id: z.uuid(),
      unitId: z.uuid(),
      unitName: z.string(),
      definitionId: z.uuid(),
      title: z.string(),
      kind: definitionKindSchema,
      participationId: z.uuid(),
    }),
  ),
});

export type Caller = z.infer<typeof callerSchema>;
export type CallerGrant = Caller["grants"][number];
export type CallerAssignment = Caller["assignments"][number];
export type TokenPair = z.infer<typeof tokenPairSchema>;

export const signInInputSchema = z.object({
  email: z.string().trim().min(1, "Enter your email.").max(320),
  password: z
    .string()
    .min(1, "Enter your password.")
    .refine((value) => new TextEncoder().encode(value).length <= 256, "Password is too long."),
});

export const acceptInvitationInputSchema = z
  .object({
    token: z.string().min(16).max(200),
    password: z.string().min(12, "Use at least 12 characters.").max(1024),
    confirm: z.string(),
  })
  .refine((value) => value.password === value.confirm, {
    message: "The passwords do not match.",
    path: ["confirm"],
  });
