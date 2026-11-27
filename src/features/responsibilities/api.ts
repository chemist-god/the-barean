import "server-only";

import { apiRequest } from "@/server/api/client";

import { assignmentListSchema, definitionListSchema } from "./schemas";

export function unitDefinitions(unitId: string, includeArchived = false) {
  return apiRequest(
    `/api/v1/units/${unitId}/responsibilities${includeArchived ? "?includeArchived=true" : ""}`,
    { schema: definitionListSchema },
  );
}

export function unitAssignments(unitId: string, status?: "ACTIVE" | "INACTIVE") {
  return apiRequest(`/api/v1/units/${unitId}/assignments${status ? `?status=${status}` : ""}`, {
    schema: assignmentListSchema,
  });
}
