import type { NextRequest } from "next/server";

import { mapSearchSchema } from "@/features/member-map/schemas";
import { apiRequest } from "@/server/api/client";
import { bffFailure, bffJson, guardBff } from "@/server/bff";

/**
 * Placed people by name or member code. POST so the term never sits in a URL,
 * a log line or the browser history; the API reads it as a query parameter.
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ orgSlug: string }> }) {
  const { orgSlug } = await params;
  const denied = await guardBff(request, orgSlug, true);
  if (denied) return denied;
  const body = (await request.json().catch(() => null)) as { q?: unknown } | null;
  const q = typeof body?.q === "string" ? body.q.trim() : "";
  if (q.length < 2 || q.length > 100) return bffJson({ kind: "invalid", code: null }, 422);
  const result = await apiRequest(`/api/v1/map/search?${new URLSearchParams({ q })}`, {
    schema: mapSearchSchema,
    canRefresh: true,
  });
  if (!result.ok) return bffFailure(result);
  return bffJson(result.data, 200);
}
