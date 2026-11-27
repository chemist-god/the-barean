import { NextResponse, type NextRequest } from "next/server";

import { peopleListPath, peoplePageSchema } from "@/features/people/schemas";
import { normalizeSearch } from "@/lib/tenant-key";
import { checkActionTenant } from "@/server/action-support";
import { apiRequest } from "@/server/api/client";

/**
 * JSON people search for client islands (⌘K, pickers). Same session and slug
 * checks as a Server Action; the API enforces person.read. Never cached.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ orgSlug: string }> },
) {
  const { orgSlug } = await params;
  const denied = await checkActionTenant(orgSlug);
  if (denied) return json({ kind: denied.kind }, denied.kind === "mismatch" ? 403 : 401);

  const search = normalizeSearch(request.nextUrl.searchParams.get("search") ?? "");
  if (!search) return json({ items: [] }, 200);
  const limitParam = Number(request.nextUrl.searchParams.get("limit") ?? "8");
  const limit = Number.isInteger(limitParam) ? Math.min(Math.max(limitParam, 1), 25) : 8;

  const result = await apiRequest(peopleListPath({ search, limit }), {
    schema: peoplePageSchema,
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
            : 502;
    return json({ kind: result.kind, correlationId: result.problem?.correlationId ?? null }, status);
  }
  return json(
    {
      items: result.data.items.map((person) => ({
        id: person.id,
        fullName: person.fullName,
        phone: person.phone,
      })),
      more: result.data.nextCursor !== null,
    },
    200,
  );
}

function json(body: unknown, status: number) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store", Vary: "Cookie" },
  });
}
