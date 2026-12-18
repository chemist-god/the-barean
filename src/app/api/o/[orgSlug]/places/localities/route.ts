import { NextResponse, type NextRequest } from "next/server";

import { isPlaceCode, localitiesSchema, normalizePlaceSearch } from "@/features/places/schemas";
import { checkActionTenant } from "@/server/action-support";
import { apiRequest } from "@/server/api/client";

/**
 * Locality type-ahead for the residence form (MP-2). Same session and slug
 * checks as a Server Action; the API enforces `residence.update`. Never cached.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ orgSlug: string }> }) {
  const { orgSlug } = await params;
  const denied = await checkActionTenant(orgSlug);
  if (denied) return json({ kind: denied.kind }, denied.kind === "mismatch" ? 403 : 401);

  const search = normalizePlaceSearch(request.nextUrl.searchParams.get("search") ?? "");
  if (search === null) return json({ items: [] }, 200);
  const query = new URLSearchParams({ search, limit: "10" });
  for (const name of ["regionCode", "districtCode"] as const) {
    const value = request.nextUrl.searchParams.get(name);
    if (value === null || value === "") continue;
    if (!isPlaceCode(value)) return json({ kind: "invalid" }, 400);
    query.set(name, value);
  }

  const result = await apiRequest(`/api/v1/places/localities?${query}`, {
    schema: localitiesSchema,
    canRefresh: true,
  });
  if (!result.ok) {
    const status =
      result.kind === "forbidden"
        ? 403
        : result.kind === "unauthenticated" || result.kind === "session-inactive"
          ? 401
          : result.kind === "rate-limited"
            ? 429
            : result.kind === "invalid"
              ? 422
              : 502;
    return json({ kind: result.kind, correlationId: result.problem?.correlationId ?? null }, status);
  }
  return json({ items: result.data.items }, 200);
}

function json(body: unknown, status: number) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store", Vary: "Cookie" },
  });
}
