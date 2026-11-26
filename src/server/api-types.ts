import { z } from "zod";

/** Login and refresh body. Matches the API `tokensResponse` contract. */
export const tokenPairSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  tokenType: z.literal("Bearer"),
  expiresAt: z.iso.datetime(),
});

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
      source: z.enum(["DIRECT", "RESPONSIBILITY"]),
    }),
  ),
  assignments: z.array(
    z.object({
      id: z.uuid(),
      unitId: z.uuid(),
      unitName: z.string(),
      definitionId: z.uuid(),
      title: z.string(),
      kind: z.enum(["POSITION", "FUNCTION"]),
      participationId: z.uuid(),
    }),
  ),
});

export type Caller = z.infer<typeof callerSchema>;
export type TokenPair = z.infer<typeof tokenPairSchema>;
