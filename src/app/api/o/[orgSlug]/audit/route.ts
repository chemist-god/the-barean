import { NextResponse, type NextRequest } from "next/server";

import { auditApiPath, auditPageSchema, parseAuditFilters } from "@/features/audit/schemas";
import { checkActionTenant } from "@/server/action-support";
import { apiRequest } from "@/server/api/client";

/** Next audit page ("Load more") for the client table. audit.read is checked by the API. */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ orgSlug: string }> },
) {
  const { orgSlug } = await params;
  const denied = await checkActionTenant(orgSlug);
  if (denied) return json({ kind: denied.kind }, denied.kind === "mismatch" ? 403 : 401);

  const raw = Object.fromEntries(request.nextUrl.searchParams);
  const filters = parseAuditFilters({ ...raw, actor: raw.actorUserId ?? raw.actor });
  const cursor = request.nextUrl.searchParams.get("cursor") ?? undefined;
  if (cursor && cursor.length > 1000) return json({ kind: "invalid" }, 400);

  const result = await apiRequest(auditApiPath(filters, cursor), {
    schema: auditPageSchema,
    canRefresh: true,
  });
  if (!result.ok) {
    const status =
      result.kind === "forbidden" ? 403
      : result.kind === "unauthenticated" || result.kind === "session-inactive" ? 401
      : result.kind === "invalid" ? 422
      : 502;
    return json(
      { kind: result.kind, code: result.problem?.code ?? null, correlationId: result.problem?.correlationId ?? null },
      status,
    );
  }
  return json(result.data, 200);
}

function json(body: unknown, status: number) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}
