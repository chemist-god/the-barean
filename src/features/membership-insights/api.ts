import "server-only";

import { cache } from "react";

import { z } from "zod";

import { apiRequest } from "@/server/api/client";

import {
  directoryPageSchema,
  filtersQuery,
  overviewSchema,
  personImportSchema,
  reportResultSchema,
  reportsSchema,
  reportQuery,
  roleTitlesSchema,
  savedViewsSchema,
  settingsSchema,
  trendSchema,
  withQuery,
  type DirectoryFilters,
  type ReportParams,
  type ScopeFilters,
} from "./schemas";

/** Deduplicated per request: the overview, directory and settings all read it. */
export const membershipSettings = cache(() =>
  apiRequest("/api/v1/membership/settings", { schema: settingsSchema }),
);

export function membershipOverview(scope: ScopeFilters) {
  return apiRequest(withQuery("/api/v1/membership/overview", filtersQuery(scope)), { schema: overviewSchema });
}

export function membershipTrend(scope: ScopeFilters, months = 12) {
  return apiRequest(withQuery("/api/v1/membership/trend", filtersQuery(scope, { months: String(months) })), {
    schema: trendSchema,
  });
}

export function directoryPath(filters: DirectoryFilters, page: { limit?: number; cursor?: string } = {}) {
  return withQuery(
    "/api/v1/directory",
    filtersQuery(filters, { limit: String(page.limit ?? 50), cursor: page.cursor }),
  );
}

export function directory(filters: DirectoryFilters, page: { limit?: number; cursor?: string } = {}) {
  return apiRequest(directoryPath(filters, page), { schema: directoryPageSchema });
}

export const roleTitles = cache(() => apiRequest("/api/v1/directory/role-titles", { schema: roleTitlesSchema }));

export function savedViews() {
  return apiRequest("/api/v1/directory/views", { schema: savedViewsSchema });
}

export const reports = cache(() => apiRequest("/api/v1/reports", { schema: reportsSchema }));

export function runReport(key: string, params: ReportParams) {
  if (!/^[a-z0-9-]{1,40}$/.test(key)) {
    return Promise.resolve({ ok: false as const, kind: "not-found" as const, problem: null });
  }
  return apiRequest(withQuery(`/api/v1/reports/${key}`, reportQuery(params)), { schema: reportResultSchema });
}

export function personImport(importId: string) {
  if (!z.uuid().safeParse(importId).success) {
    return Promise.resolve({ ok: false as const, kind: "not-found" as const, problem: null });
  }
  return apiRequest(`/api/v1/people/imports/${importId}`, { schema: personImportSchema });
}
