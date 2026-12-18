import type { NextRequest } from "next/server";

import { participationListSchema } from "@/features/participation/schemas";
import { apiRequest } from "@/server/api/client";
import { bffFailure, bffJson, guardBff } from "@/server/bff";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * A person's participations for the transfer dialog (choosing what they move
 * from). Same session and slug checks as a Server Action; the API enforces
 * participation.read. Never cached.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ orgSlug: string; personId: string }> },
) {
  const { orgSlug, personId } = await params;
  const denied = await guardBff(request, orgSlug, false);
  if (denied) return denied;
  if (!UUID.test(personId)) return bffJson({ kind: "not-found", code: null, correlationId: null }, 404);
  const result = await apiRequest(`/api/v1/people/${personId}/participations`, {
    schema: participationListSchema,
    canRefresh: true,
  });
  if (!result.ok) return bffFailure(result);
  return bffJson({ items: result.data.items.filter((p) => p.status !== "INACTIVE") }, 200);
}
