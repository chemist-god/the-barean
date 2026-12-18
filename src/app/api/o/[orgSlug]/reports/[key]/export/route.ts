import type { NextRequest } from "next/server";

import { reportParamsSchema } from "@/features/membership-insights/schemas";
import { apiText } from "@/server/api/client";
import { bffFailure, bffJson, csvDownload, guardBff } from "@/server/bff";

/** CSV of one report. The API requires person.export plus the report's own actions, and audits it. */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ orgSlug: string; key: string }> },
) {
  const { orgSlug, key } = await params;
  const denied = await guardBff(request, orgSlug, true);
  if (denied) return denied;
  if (!/^[a-z0-9-]{1,40}$/.test(key)) return bffJson({ kind: "not-found", code: null }, 404);
  const values = reportParamsSchema.safeParse(await request.json().catch(() => ({})));
  if (!values.success) return bffJson({ kind: "invalid", code: null }, 422);
  const result = await apiText(`/api/v1/reports/${key}/export`, {
    method: "POST",
    body: { json: values.data },
    expect: [200],
    idempotencyKey: null,
  });
  if (!result.ok) return bffFailure(result);
  const { text, headers } = result.response;
  return csvDownload(text, headers.contentDisposition, headers.rowCount, `${key}.csv`);
}
