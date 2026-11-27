import "server-only";

import { apiRequest } from "@/server/api/client";

import { auditActionsSchema, auditApiPath, auditPageSchema, type AuditFilters } from "./schemas";

export function auditPage(filters: AuditFilters, cursor?: string) {
  return apiRequest(auditApiPath(filters, cursor), { schema: auditPageSchema });
}

export function auditActions() {
  return apiRequest("/api/v1/audit/actions", { schema: auditActionsSchema });
}
