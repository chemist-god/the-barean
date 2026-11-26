/** Query keys start with the organization and the session, and are never persisted. */
export function tenantKey(
  organizationId: string,
  sessionId: string,
  ...parts: readonly string[]
) {
  return [organizationId, sessionId, ...parts] as const;
}
