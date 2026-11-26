/** Refresh before the access token is within this window of expiry. */
export const ACCESS_REFRESH_SKEW_MS = 30_000;

export function accessTokenNeedsRefresh(
  accessExpiresAt: string,
  now: number,
): boolean {
  const expiresAt = Date.parse(accessExpiresAt);
  if (Number.isNaN(expiresAt)) return true;
  return expiresAt - now <= ACCESS_REFRESH_SKEW_MS;
}
