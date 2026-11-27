import "server-only";

import { apiRequest } from "@/server/api/client";

import { membershipHistorySchema } from "./schemas";

/** Newest first is not guaranteed by the API; callers sort for display. */
export function membershipHistory(personId: string) {
  return apiRequest(`/api/v1/people/${personId}/memberships`, { schema: membershipHistorySchema });
}
