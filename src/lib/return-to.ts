const ORIGIN = "http://bff.local";

/** Same-origin path only. Rejects protocol-relative and backslash redirects. */
export function safeReturnPath(value: string | null | undefined): string | null {
  if (value == null || value.length === 0 || value.length > 2048) return null;
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  if (value.includes("\\") || value.includes("\0") || value.includes("@")) {
    return null;
  }

  let url: URL;
  try {
    url = new URL(value, ORIGIN);
  } catch {
    return null;
  }
  if (url.origin !== ORIGIN || url.username || url.password) return null;
  let pathname = url.pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    return null;
  }
  if (!pathname.startsWith("/") || pathname.startsWith("//") || pathname.includes("\\")) {
    return null;
  }
  // Never bounce back into an API route (refresh loops, JSON endpoints).
  if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
    return null;
  }
  return `${url.pathname}${url.search}`;
}

export function returnPathFromReferer(
  referer: string | null,
  origin: string,
): string | null {
  if (!referer) return null;
  try {
    const url = new URL(referer);
    if (url.origin !== origin) return null;
    return safeReturnPath(`${url.pathname}${url.search}`);
  } catch {
    return null;
  }
}
