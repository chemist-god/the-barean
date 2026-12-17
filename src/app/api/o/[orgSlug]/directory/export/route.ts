import type { NextRequest } from "next/server";

import { directoryFiltersSchema } from "@/features/membership-insights/schemas";
import { apiText } from "@/server/api/client";
import { bffFailure, bffJson, csvDownload, guardBff } from "@/server/bff";

/** CSV of the directory with the given filters. The API requires person.export and audits it. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ orgSlug: string }> }) {
  const { orgSlug } = await params;
  const denied = await guardBff(request, orgSlug, true);
  if (denied) return denied;
  const filters = directoryFiltersSchema.safeParse(await request.json().catch(() => ({})));
  if (!filters.success) return bffJson({ kind: "invalid", code: null }, 422);
  const result = await apiText("/api/v1/directory/export", {
    method: "POST",
    body: { json: filters.data },
    expect: [200],
    idempotencyKey: null,
  });
  if (!result.ok) return bffFailure(result);
  const { text, headers } = result.response;
  return csvDownload(text, headers.contentDisposition, headers.rowCount, "directory.csv");
}
