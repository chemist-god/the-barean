import "server-only";

import { z } from "zod";

import { apiRequest } from "@/server/api/client";

import { accessListSchema, accessSchema } from "./schemas";

export function listAccess() {
  return apiRequest("/api/v1/access", { schema: accessListSchema });
}

export function getAccess(accessId: string) {
  if (!z.uuid().safeParse(accessId).success) {
    return Promise.resolve({ ok: false as const, kind: "not-found" as const, problem: null });
  }
  return apiRequest(`/api/v1/access/${accessId}`, { schema: accessSchema });
}
