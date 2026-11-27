/**
 * The `__Host-` prefix makes the browser refuse the cookie unless it is
 * Secure, Path=/ and has no Domain, so a sibling subdomain cannot plant or
 * scope it. Browsers only accept Secure cookies over https (localhost aside,
 * inconsistently), so plain http development keeps the unprefixed name.
 */
export function sessionCookieName(production: boolean): string {
  return production ? "__Host-coh_session" : "coh_session";
}

export const SESSION_COOKIE = sessionCookieName(
  process.env.NODE_ENV === "production",
);

export function sessionCookieOptions(production: boolean, maxAge: number) {
  return {
    httpOnly: true,
    secure: production,
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}
