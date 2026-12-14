"use client";

import { useQuery } from "@tanstack/react-query";

import { tenantKey } from "@/lib/tenant-key";

import { SearchFailure, useDebounced } from "../people/use-people-search";
import { normalizePlaceSearch, type Locality } from "./schemas";

type Scope = { orgSlug: string; organizationId: string; sessionId: string };

/**
 * Locality type-ahead through the BFF, optionally within a region or
 * district. Debounced 250 ms; a newer query cancels the stale request.
 * Reference data, so results stay fresh for five minutes.
 */
export function useLocalitySearch(
  scope: Scope,
  input: string,
  within: { regionCode?: string; districtCode?: string },
  enabled = true,
) {
  const query = normalizePlaceSearch(useDebounced(input, 250));
  const regionCode = within.regionCode ?? "";
  const districtCode = within.districtCode ?? "";
  return useQuery<Locality[], SearchFailure>({
    queryKey: tenantKey(scope.organizationId, scope.sessionId, "locality-search", query ?? "", regionCode, districtCode),
    enabled: enabled && query !== null,
    staleTime: 5 * 60_000,
    queryFn: async ({ signal }) => {
      const params = new URLSearchParams({ search: query ?? "" });
      if (regionCode) params.set("regionCode", regionCode);
      if (districtCode) params.set("districtCode", districtCode);
      const response = await fetch(`/api/o/${scope.orgSlug}/places/localities?${params}`, {
        signal,
        credentials: "same-origin",
        cache: "no-store",
      });
      const body = (await response.json().catch(() => ({}))) as {
        items?: Locality[];
        kind?: string;
        correlationId?: string | null;
      };
      if (!response.ok) throw new SearchFailure(body.kind ?? "unavailable", body.correlationId ?? null);
      return body.items ?? [];
    },
  });
}
