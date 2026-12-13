import { NextResponse, type NextRequest } from "next/server";

import { showsMap } from "@/lib/map-tiles";
import { safeReturnPath } from "@/lib/return-to";
import {
  baselineSecurityHeaders,
  contentSecurityPolicy,
  protectedTenantPath,
} from "@/lib/security-headers";
import { SESSION_COOKIE } from "@/server/session-cookie-name";

/**
 * Coarse gate in front of every page. It sets security headers with a fresh
 * CSP nonce, forwards the requested path for return links, and sends visitors
 * without any session cookie to their organization's sign-in. It makes no
 * authorization decision: layouts, Server Actions and the API do that.
 */
export function proxy(request: NextRequest) {
  const dev = process.env.NODE_ENV === "development";
  const production = process.env.NODE_ENV === "production";
  const { pathname, search } = request.nextUrl;

  const tenant = protectedTenantPath(pathname);
  if (tenant && !request.cookies.has(SESSION_COOKIE)) {
    const login = new URL(`/o/${tenant.slug}/login`, request.url);
    const returnTo = safeReturnPath(`${pathname}${search}`);
    if (returnTo && returnTo !== `/o/${tenant.slug}`) {
      login.searchParams.set("returnTo", returnTo);
    }
    const redirect = NextResponse.redirect(login);
    applyBaseline(redirect.headers, production);
    redirect.headers.set("Cache-Control", "no-store");
    return redirect;
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = contentSecurityPolicy(nonce, dev, showsMap(pathname));

  const forwarded = new Headers(request.headers);
  forwarded.set("x-nonce", nonce);
  forwarded.set("content-security-policy", csp);
  // Overwrite anything the client sent; layouts read this for return links.
  forwarded.set("x-coh-path", `${pathname}${search}`.slice(0, 2048));

  const response = NextResponse.next({ request: { headers: forwarded } });
  response.headers.set("Content-Security-Policy", csp);
  applyBaseline(response.headers, production);
  return response;
}

function applyBaseline(headers: Headers, production: boolean) {
  for (const [name, value] of Object.entries(baselineSecurityHeaders(production))) {
    headers.set(name, value);
  }
}

export const config = {
  matcher: [
    "/((?!api/|_next/static|_next/image|favicon.ico|brand/|illustrations/|robots.txt).*)",
  ],
};
