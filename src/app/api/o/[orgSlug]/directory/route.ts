import type { NextRequest } from "next/server";

import { directoryPath } from "@/features/membership-insights/api";
import { directoryPageSchema, parseDirectoryFilters } from "@/features/membership-insights/schemas";
import { apiRequest } from "@/server/api/client";
import { bffFailure, bffJson, guardBff } from "@/server/bff";

/**
 * Directory pages for the client island (filters, search, load more). Same
 * session and slug checks as a Server Action; the API enforces person.read and
 * the column permissions. Never cached.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ orgSlug: string }> }) {
  const { orgSlug } = await params;
  const denied = await guardBff(request, orgSlug, false);
  if (denied) return denied;
  const raw = Object.fromEntries(request.nextUrl.searchParams.entries());
  const filters = parseDirectoryFilters(raw);
  const cursor = request.nextUrl.searchParams.get("cursor") ?? undefined;
  if (cursor && cursor.length > 1000) return bffJson({ kind: "invalid", code: "INVALID_CURSOR" }, 422);
  const limitParam = Number(request.nextUrl.searchParams.get("limit") ?? "50");
  const limit = Number.isInteger(limitParam) ? Math.min(Math.max(limitParam, 1), 100) : 50;
  const result = await apiRequest(directoryPath(filters, { limit, cursor }), {
    schema: directoryPageSchema,
    canRefresh: true,
  });
  if (!result.ok) return bffFailure(result);
  return bffJson(result.data, 200);
}
