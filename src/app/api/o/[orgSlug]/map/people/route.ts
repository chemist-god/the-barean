import type { NextRequest } from "next/server";

import { boundsSchema, mapPeoplePath, mapPeopleSchema, parseMapFilters } from "@/features/member-map/schemas";
import { apiRequest } from "@/server/api/client";
import { bffFailure, bffJson, guardBff } from "@/server/bff";

/**
 * People inside a bounding box. The box is checked here as well as by the API
 * (at most 1.5°), so a malformed request never reaches it. The API decides who
 * may be seen (person_location.read, organization-wide or per unit).
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ orgSlug: string }> }) {
  const { orgSlug } = await params;
  const denied = await guardBff(request, orgSlug, false);
  if (denied) return denied;
  const raw = Object.fromEntries(request.nextUrl.searchParams.entries());
  const bounds = boundsSchema.safeParse(raw);
  if (!bounds.success) return bffJson({ kind: "invalid", code: "MAP_BOUNDS_INVALID" }, 422);
  const result = await apiRequest(mapPeoplePath(parseMapFilters(raw), bounds.data), {
    schema: mapPeopleSchema,
    canRefresh: true,
  });
  if (!result.ok) return bffFailure(result);
  return bffJson(result.data, 200);
}
