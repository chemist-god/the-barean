import type { NextRequest } from "next/server";

import { mapUnplaced } from "@/features/member-map/api";
import { bffFailure, bffJson, guardBff } from "@/server/bff";

/** People without an exact point ("needs a better location"). The API requires person_location.read. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ orgSlug: string }> }) {
  const { orgSlug } = await params;
  const denied = await guardBff(request, orgSlug, false);
  if (denied) return denied;
  const limitParam = Number(request.nextUrl.searchParams.get("limit") ?? "20");
  const limit = Number.isInteger(limitParam) ? Math.min(Math.max(limitParam, 1), 50) : 20;
  const result = await mapUnplaced(limit);
  if (!result.ok) return bffFailure(result);
  return bffJson(result.data, 200);
}
