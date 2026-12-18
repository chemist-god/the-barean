import type { NextRequest } from "next/server";

import { personImportSchema } from "@/features/membership-insights/schemas";
import { apiText } from "@/server/api/client";
import { bffFailure, bffJson, guardBff } from "@/server/bff";

const MAX_BYTES = 2 * 1024 * 1024;

/**
 * Uploads a CSV file as an import draft. Nothing is created until the officer
 * commits it. The API requires person.import and person.create.
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ orgSlug: string }> }) {
  const { orgSlug } = await params;
  const denied = await guardBff(request, orgSlug, true);
  if (denied) return denied;
  const length = Number(request.headers.get("content-length") ?? "0");
  if (length > MAX_BYTES) return bffJson({ kind: "invalid", code: "IMPORT_FILE_TOO_LARGE" }, 413);
  const text = await request.text();
  if (text.length === 0) return bffJson({ kind: "invalid", code: "CSV_EMPTY" }, 422);
  if (new TextEncoder().encode(text).length > MAX_BYTES) {
    return bffJson({ kind: "invalid", code: "IMPORT_FILE_TOO_LARGE" }, 413);
  }
  const rawName = request.nextUrl.searchParams.get("fileName") ?? "people.csv";
  const fileName = rawName.replace(/[^\w .()-]/g, "").slice(0, 200) || "people.csv";
  const result = await apiText(`/api/v1/people/imports?fileName=${encodeURIComponent(fileName)}`, {
    method: "POST",
    body: { text, contentType: "text/csv" },
    expect: [201],
  });
  if (!result.ok) return bffFailure(result);
  let body: unknown = null;
  try {
    body = JSON.parse(result.response.text);
  } catch {
    body = null;
  }
  const parsed = personImportSchema.safeParse(body);
  if (!parsed.success) return bffJson({ kind: "unavailable", code: null }, 502);
  return bffJson(parsed.data, 201);
}
