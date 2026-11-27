import "server-only";

import { z } from "zod";

import { apiRequest } from "@/server/api/client";

import { unitSchema, unitTreeSchema } from "./schemas";

export function unitTree(includeArchived = false) {
  return apiRequest(`/api/v1/units${includeArchived ? "?includeArchived=true" : ""}`, {
    schema: unitTreeSchema,
  });
}

export function getUnit(unitId: string) {
  if (!z.uuid().safeParse(unitId).success) {
    return Promise.resolve({ ok: false as const, kind: "not-found" as const, problem: null });
  }
  return apiRequest(`/api/v1/units/${unitId}`, { schema: unitSchema });
}
