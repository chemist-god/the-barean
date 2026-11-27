import "server-only";

import { apiRequest } from "@/server/api/client";

import { participationListSchema, type ParticipationStatus } from "./schemas";

export function unitParticipations(unitId: string, status?: ParticipationStatus) {
  const query = status ? `?status=${status}` : "";
  return apiRequest(`/api/v1/units/${unitId}/participations${query}`, {
    schema: participationListSchema,
  });
}

export function personParticipations(personId: string) {
  return apiRequest(`/api/v1/people/${personId}/participations`, {
    schema: participationListSchema,
  });
}
