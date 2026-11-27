/** Query keys start with the organization and the session, and are never persisted. */
export function tenantKey(
  organizationId: string,
  sessionId: string,
  ...parts: readonly string[]
) {
  return [organizationId, sessionId, ...parts] as const;
}

/** People search through the BFF; mirrors the API's 1–100 character search. */
export function normalizeSearch(value: string): string | null {
  const trimmed = value.trim().replace(/\s+/g, " ");
  if (trimmed.length < 2 || trimmed.length > 100) return null;
  return trimmed;
}
