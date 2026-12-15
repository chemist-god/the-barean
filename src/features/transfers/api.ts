import "server-only";

import { apiRequest } from "@/server/api/client";

import { transferPageSchema, transferTypesSchema, type TransferStatus } from "./schemas";

export function transferTypes(includeArchived = false) {
  return apiRequest(`/api/v1/transfer-types${includeArchived ? "?includeArchived=true" : ""}`, {
    schema: transferTypesSchema,
  });
}

export function listTransfers(query: { status?: TransferStatus; personId?: string; cursor?: string; limit?: number }) {
  if (query.cursor && query.cursor.length > 200) {
    return Promise.resolve({ ok: false as const, kind: "invalid" as const, problem: null });
  }
  const params = new URLSearchParams({ limit: String(query.limit ?? 25) });
  if (query.status) params.set("status", query.status);
  if (query.personId) params.set("personId", query.personId);
  if (query.cursor) params.set("cursor", query.cursor);
  return apiRequest(`/api/v1/transfers?${params.toString()}`, { schema: transferPageSchema });
}
