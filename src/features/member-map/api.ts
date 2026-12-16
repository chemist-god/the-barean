import "server-only";

import { apiRequest } from "@/server/api/client";
import { withQuery } from "@/features/membership-insights/schemas";

import { mapAreasSchema, mapQuery, mapUnplacedSchema, type MapFilters } from "./schemas";

/** Area totals for the first paint; the client island refreshes them on filter changes. */
export function mapAreas(filters: MapFilters) {
  return apiRequest(withQuery("/api/v1/map/areas", mapQuery(filters)), { schema: mapAreasSchema });
}

export function mapUnplaced(limit = 20) {
  return apiRequest(`/api/v1/map/unplaced?limit=${limit}`, { schema: mapUnplacedSchema });
}
