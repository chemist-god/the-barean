import "server-only";

import { cache } from "react";

import { z } from "zod";

import { apiRequest } from "@/server/api/client";

import { accessListSchema, accessSchema, presetListSchema } from "./schemas";

export function listAccess() {
  return apiRequest("/api/v1/access", { schema: accessListSchema });
}

/** Deduplicated per request (layout + page). */
export const getAccess = cache((accessId: string) => {
  if (!z.uuid().safeParse(accessId).success) {
    return Promise.resolve({ ok: false as const, kind: "not-found" as const, problem: null });
  }
  return apiRequest(`/api/v1/access/${accessId}`, { schema: accessSchema });
});

export const listPresets = cache(() => apiRequest("/api/v1/access/presets", { schema: presetListSchema }));
