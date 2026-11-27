import "server-only";

import { z } from "zod";

import { apiRequest } from "@/server/api/client";

import { peopleListPath, peoplePageSchema, personSchema } from "./schemas";

export function listPeople(query: { search?: string; cursor?: string; limit?: number }) {
  return apiRequest(peopleListPath(query), { schema: peoplePageSchema });
}

export function getPerson(personId: string) {
  if (!z.uuid().safeParse(personId).success) {
    return Promise.resolve({ ok: false as const, kind: "not-found" as const, problem: null });
  }
  return apiRequest(`/api/v1/people/${personId}`, { schema: personSchema });
}
