"use server";

import type { ActionResult } from "@/lib/action-result";
import {
  idempotencyKeyFrom,
  inputFailure,
  isUuid,
  notFoundFailure,
  tenantWrite,
} from "@/server/action-support";

import {
  achievementSchema,
  achievementTypeInputSchema,
  achievementTypeSchema,
  awardInputSchema,
  type Achievement,
  type AchievementType,
  type AchievementTypeInput,
  type AwardInput,
} from "./schemas";

const clean = (input: AchievementTypeInput) => ({
  name: input.name,
  description: input.description || null,
  category: input.category || null,
});

export async function defineAchievementTypeAction(
  orgSlug: string,
  input: AchievementTypeInput,
  key: string,
): Promise<ActionResult<AchievementType>> {
  const parsed = achievementTypeInputSchema.safeParse(input);
  if (!parsed.success) return inputFailure(parsed.error);
  return tenantWrite(orgSlug, "/api/v1/achievement-types", {
    method: "POST",
    body: clean(parsed.data),
    schema: achievementTypeSchema,
    expect: [201],
    idempotencyKey: idempotencyKeyFrom(key),
  });
}

export async function changeAchievementTypeAction(
  orgSlug: string,
  typeId: string,
  input: AchievementTypeInput,
): Promise<ActionResult<AchievementType>> {
  if (!isUuid(typeId)) return notFoundFailure;
  const parsed = achievementTypeInputSchema.safeParse(input);
  if (!parsed.success) return inputFailure(parsed.error);
  return tenantWrite(orgSlug, `/api/v1/achievement-types/${typeId}`, {
    method: "PATCH",
    body: clean(parsed.data),
    schema: achievementTypeSchema,
    expect: [200],
  });
}

export async function archiveAchievementTypeAction(
  orgSlug: string,
  typeId: string,
): Promise<ActionResult<AchievementType>> {
  if (!isUuid(typeId)) return notFoundFailure;
  return tenantWrite(orgSlug, `/api/v1/achievement-types/${typeId}/archive`, {
    method: "POST",
    schema: achievementTypeSchema,
    expect: [200],
  });
}

export async function awardAchievementAction(
  orgSlug: string,
  personId: string,
  input: AwardInput,
  key: string,
): Promise<ActionResult<Achievement>> {
  if (!isUuid(personId)) return notFoundFailure;
  const parsed = awardInputSchema.safeParse(input);
  if (!parsed.success) return inputFailure(parsed.error);
  return tenantWrite(orgSlug, `/api/v1/people/${personId}/achievements`, {
    method: "POST",
    body: { ...parsed.data, note: parsed.data.note || null },
    schema: achievementSchema,
    expect: [201],
    idempotencyKey: idempotencyKeyFrom(key),
  });
}

export async function revokeAchievementAction(orgSlug: string, achievementId: string): Promise<ActionResult<Achievement>> {
  if (!isUuid(achievementId)) return notFoundFailure;
  return tenantWrite(orgSlug, `/api/v1/achievements/${achievementId}/revoke`, {
    method: "POST",
    schema: achievementSchema,
    expect: [200],
  });
}
