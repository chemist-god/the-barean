import "server-only";

import { cache } from "react";

import { z } from "zod";

import { apiRequest } from "@/server/api/client";

import { peopleListPath, peoplePageSchema, personSchema } from "./schemas";

export function listPeople(query: { search?: string; cursor?: string; limit?: number }) {
  return apiRequest(peopleListPath(query), { schema: peoplePageSchema });
}

/** Deduplicated per request (layout + page). */
export const getPerson = cache((personId: string) => {
  if (!z.uuid().safeParse(personId).success) {
    return Promise.resolve({ ok: false as const, kind: "not-found" as const, problem: null });
  }
  return apiRequest(`/api/v1/people/${personId}`, { schema: personSchema });
});
