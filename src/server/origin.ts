/**
 * CSRF check for state-changing route handlers.
 *
 * Browsers send `Origin` on every cross-origin request and on same-origin
 * POST/PUT/PATCH/DELETE. `Sec-Fetch-Site` is sent by every current browser.
 * A request passes only when it is provably same-origin. Server Actions get
 * the equivalent check from Next.js itself.
 */
export function isSameOriginRequest(input: {
  method: string;
  origin: string | null;
  secFetchSite: string | null;
  host: string | null;
}): boolean {
  if (input.secFetchSite && input.secFetchSite !== "same-origin") return false;
  if (!input.origin) {
    // No Origin on a write: only acceptable when the browser asserts same-origin.
    return input.secFetchSite === "same-origin";
  }
  if (!input.host) return false;
  try {
    return new URL(input.origin).host === input.host;
  } catch {
    return false;
  }
}
