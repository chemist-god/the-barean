import "server-only";

import { apiRequest } from "@/server/api/client";

import {
  membershipHistorySchema,
  membershipPageSchema,
  membershipsPath,
  type MembershipStatus,
} from "./schemas";

/** Newest first is not guaranteed by the API; callers sort for display. */
export function membershipHistory(personId: string) {
  return apiRequest(`/api/v1/people/${personId}/memberships`, { schema: membershipHistorySchema });
}

export function listMemberships(query: { status: MembershipStatus; cursor?: string }) {
  if (query.cursor && query.cursor.length > 1000) {
    return Promise.resolve({ ok: false as const, kind: "invalid" as const, problem: null });
  }
  return apiRequest(membershipsPath(query), { schema: membershipPageSchema });
}
