import type { NextRequest } from "next/server";

import { mapAreas } from "@/features/member-map/api";
import { parseMapFilters } from "@/features/member-map/schemas";
import { bffFailure, bffJson, guardBff } from "@/server/bff";

/** Area totals for the map island when filters change. The API requires membership_insight.read. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ orgSlug: string }> }) {
  const { orgSlug } = await params;
  const denied = await guardBff(request, orgSlug, false);
  if (denied) return denied;
  const result = await mapAreas(parseMapFilters(Object.fromEntries(request.nextUrl.searchParams.entries())));
  if (!result.ok) return bffFailure(result);
  return bffJson(result.data, 200);
}
