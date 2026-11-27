"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { normalizeSearch, tenantKey } from "@/lib/tenant-key";

export type PersonHit = { id: string; fullName: string; phone: string | null };
export type PeopleSearchData = { items: PersonHit[]; more: boolean };

export class SearchFailure extends Error {
  constructor(
    readonly kind: string,
    readonly correlationId: string | null,
  ) {
    super(kind);
  }
}

export function useDebounced<T>(value: T, delay = 250): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

/**
 * Server-scoped people search through the BFF. Debounced 250 ms; TanStack
 * Query passes an AbortSignal so a newer query cancels the stale request.
 * Cached per organization + session + query.
 */
export function usePeopleSearch(
  scope: { orgSlug: string; organizationId: string; sessionId: string },
  input: string,
  enabled = true,
) {
  const query = normalizeSearch(useDebounced(input, 250));
  return useQuery<PeopleSearchData, SearchFailure>({
    queryKey: tenantKey(scope.organizationId, scope.sessionId, "people-search", query ?? ""),
    enabled: enabled && query !== null,
    staleTime: 30_000,
    queryFn: async ({ signal }) => {
      const response = await fetch(
        `/api/o/${scope.orgSlug}/people?search=${encodeURIComponent(query ?? "")}`,
        { signal, credentials: "same-origin", cache: "no-store" },
      );
      const body = (await response.json().catch(() => ({}))) as Partial<PeopleSearchData> & {
        kind?: string;
        correlationId?: string | null;
      };
      if (!response.ok) {
        throw new SearchFailure(body.kind ?? "unavailable", body.correlationId ?? null);
      }
      return { items: body.items ?? [], more: Boolean(body.more) };
    },
  });
}
