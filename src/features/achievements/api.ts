import "server-only";

import { z } from "zod";

import { apiRequest } from "@/server/api/client";

import { achievementsSchema, achievementTypesSchema } from "./schemas";

export function achievementTypes(includeArchived = false) {
  return apiRequest(`/api/v1/achievement-types${includeArchived ? "?includeArchived=true" : ""}`, {
    schema: achievementTypesSchema,
  });
}

export function personAchievements(personId: string) {
  if (!z.uuid().safeParse(personId).success) {
    return Promise.resolve({ ok: false as const, kind: "not-found" as const, problem: null });
  }
  return apiRequest(`/api/v1/people/${personId}/achievements`, { schema: achievementsSchema });
}
