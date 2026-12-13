import { MAP_TILE_ORIGIN } from "./map-tiles";

/**
 * Security headers shared by the proxy (pages, with a per-request nonce) and
 * next.config (static assets). Pure so they can be unit tested.
 */
export function contentSecurityPolicy(nonce: string, dev: boolean, mapTiles = false): string {
  const directives = [
    "default-src 'self'",
    // Next.js applies the nonce to its framework and page scripts;
    // 'strict-dynamic' lets those load their own chunks. React needs eval in dev only.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    // Radix, sonner and React style attributes write inline styles at runtime;
    // nonces cannot cover style attributes. Scripts stay strict.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    // A map page also fetches its basemap from the one tile origin (lib/map-tiles).
    mapTiles ? `connect-src 'self' ${MAP_TILE_ORIGIN}` : "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "manifest-src 'self'",
    "worker-src 'self' blob:",
  ];
  if (!dev) directives.push("upgrade-insecure-requests");
  return directives.join("; ");
}

export function baselineSecurityHeaders(production: boolean): Record<string, string> {
  const values: Record<string, string> = {
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Content-Type-Options": "nosniff",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    "Cross-Origin-Opener-Policy": "same-origin",
    "X-Frame-Options": "DENY",
  };
  if (production) {
    values["Strict-Transport-Security"] = "max-age=63072000; includeSubDomains";
  }
  return values;
}

/** `/o/<slug>/…` paths that need a session, or null for public paths. */
export function protectedTenantPath(pathname: string): { slug: string } | null {
  const match = /^\/o\/([a-z0-9]+(?:-[a-z0-9]+)*)(\/.*)?$/.exec(pathname);
  if (!match) return null;
  const rest = match[2] ?? "";
  if (rest === "/login" || rest.startsWith("/login/")) return null;
  return { slug: match[1] };
}
