import { z } from "zod";

/** Mirrors the achievements API (V04-ADR-046). */
export const achievementTypeSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  description: z.string().nullable(),
  category: z.string().nullable(),
  status: z.enum(["ACTIVE", "ARCHIVED"]),
});
export type AchievementType = z.infer<typeof achievementTypeSchema>;
export const achievementTypesSchema = z.object({ items: z.array(achievementTypeSchema) });

export const achievementSchema = z.object({
  id: z.uuid(),
  personId: z.uuid(),
  achievementTypeId: z.uuid(),
  typeName: z.string(),
  category: z.string().nullable(),
  achievedOn: z.iso.date(),
  note: z.string().nullable(),
  status: z.enum(["ACTIVE", "REVOKED"]),
  recordedAt: z.iso.datetime(),
  revokedAt: z.iso.datetime().nullable(),
});
export type Achievement = z.infer<typeof achievementSchema>;
export const achievementsSchema = z.object({ items: z.array(achievementSchema) });

export const achievementTypeInputSchema = z.object({
  name: z.string().trim().min(1, "Name the achievement").max(80, "At most 80 characters"),
  description: z.string().trim().max(300, "At most 300 characters").nullable(),
  category: z.string().trim().max(60, "At most 60 characters").nullable(),
});
export type AchievementTypeInput = z.infer<typeof achievementTypeInputSchema>;

export const awardInputSchema = z.object({
  achievementTypeId: z.uuid("Choose an achievement"),
  achievedOn: z.iso.date("Give the date it was achieved"),
  note: z.string().trim().max(500, "At most 500 characters").nullable(),
});
export type AwardInput = z.infer<typeof awardInputSchema>;
