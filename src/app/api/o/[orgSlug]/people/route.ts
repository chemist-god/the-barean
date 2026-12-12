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

  // No `search` parameter lists everyone (directory paging); a present but
  // too-short search returns nothing rather than everyone.
  const rawSearch = request.nextUrl.searchParams.get("search");
  const search = rawSearch === null ? undefined : normalizeSearch(rawSearch);
  if (search === null) return json({ items: [], more: false, nextCursor: null }, 200);
  const cursor = request.nextUrl.searchParams.get("cursor") ?? undefined;
  if (cursor && cursor.length > 1000) return json({ kind: "invalid" }, 400);
  const limitParam = Number(request.nextUrl.searchParams.get("limit") ?? "8");
  // The people API accepts 1–100. Callers that omit limit keep the small search page.
  const limit = Number.isInteger(limitParam) ? Math.min(Math.max(limitParam, 1), 100) : 8;

  const result = await apiRequest(peopleListPath({ search, cursor, limit }), {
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
            : result.kind === "invalid"
              ? 422
              : 502;
    return json({ kind: result.kind, correlationId: result.problem?.correlationId ?? null }, status);
  }
  return json(
    {
      items: result.data.items.map((person) => ({
        id: person.id,
        fullName: person.fullName,
        phone: person.phone,
        createdAt: person.createdAt,
      })),
      more: result.data.nextCursor !== null,
      nextCursor: result.data.nextCursor,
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
