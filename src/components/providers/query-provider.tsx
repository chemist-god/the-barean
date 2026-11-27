"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";

/**
 * In-memory only, never persisted. One client per organization + session:
 * the provider is keyed by both, so a tenant switch or a new session mounts a
 * fresh cache. Sign-out and SESSION_INACTIVE leave via full navigation, which
 * discards it too. Query keys start with [organizationId, sessionId, …].
 */
export function TenantQueryProvider({
  organizationId,
  sessionId,
  children,
}: {
  organizationId: string;
  sessionId: string;
  children: ReactNode;
}) {
  return (
    <ScopedProvider key={`${organizationId}:${sessionId}`}>{children}</ScopedProvider>
  );
}

function ScopedProvider({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: false,
            refetchOnWindowFocus: false,
            staleTime: 30_000,
            gcTime: 5 * 60_000,
          },
          mutations: { retry: false },
        },
      }),
  );
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
