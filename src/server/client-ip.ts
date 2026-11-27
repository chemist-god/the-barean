import { isIP } from "node:net";

/**
 * Client address to forward to the API, or null.
 *
 * `X-Forwarded-For` is client-controlled unless a proxy we trust rewrites it.
 * With `trustedHops = 0` (the default) Next.js is the edge: nothing is
 * forwarded and the API rate-limits on the BFF address. With N trusted
 * proxies in front of Next.js, each appends the address it saw, so the client
 * is the Nth entry from the right. Anything left of that is attacker-supplied.
 */
export function forwardedClientIp(
  forwardedFor: string | null,
  trustedHops: number,
): string | null {
  if (!Number.isInteger(trustedHops) || trustedHops < 1) return null;
  if (!forwardedFor || forwardedFor.length > 2048) return null;
  const hops = forwardedFor
    .split(",")
    .map((hop) => hop.trim())
    .filter((hop) => hop.length > 0);
  const candidate = hops[hops.length - trustedHops];
  if (!candidate) return null;
  return isIP(candidate) === 0 ? null : candidate;
}

export function parseTrustedHops(raw: string | undefined): number {
  if (raw === undefined || raw.trim() === "") return 0;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 0 || value > 10) {
    throw new Error("TRUSTED_PROXY_HOPS must be an integer from 0 to 10.");
  }
  return value;
}
