import "server-only";

import { cache } from "react";

import { z } from "zod";

import { apiRequest } from "@/server/api/client";

import { unitSchema, unitTreeSchema } from "./schemas";

/** Deduplicated per request (layout + page). */
export const unitTree = cache((includeArchived = false) => {
  return apiRequest(`/api/v1/units${includeArchived ? "?includeArchived=true" : ""}`, {
    schema: unitTreeSchema,
  });
});

/** Deduplicated per request (layout + page). */
export const getUnit = cache((unitId: string) => {
  if (!z.uuid().safeParse(unitId).success) {
    return Promise.resolve({ ok: false as const, kind: "not-found" as const, problem: null });
  }
  return apiRequest(`/api/v1/units/${unitId}`, { schema: unitSchema });
});
