import { NextResponse, type NextRequest } from "next/server";

import { safeReturnPath } from "@/lib/return-to";
import { tryReadRuntimeConfig } from "@/server/config";
import { isSameOriginRequest } from "@/server/origin";
import { slugForOrganizationId } from "@/server/organizations";
import { refreshCurrentSession } from "@/server/session";
import { clearSessionCookie, readSession } from "@/server/session-cookie";

/**
 * Rotates the session's refresh token. POST only, and only from this origin:
 * a cross-site page cannot make the browser rotate (and so race) a session.
 * Answers with where to go next; the client navigates there.
 */
export async function POST(request: NextRequest) {
  if (
    !isSameOriginRequest({
      method: request.method,
      origin: request.headers.get("origin"),
      secFetchSite: request.headers.get("sec-fetch-site"),
      host: request.headers.get("host"),
    })
  ) {
    return json({ error: "Forbidden" }, 403);
  }

  let requested: string | null = null;
  try {
    const body = (await request.json()) as { returnTo?: unknown };
    requested = typeof body.returnTo === "string" ? safeReturnPath(body.returnTo) : null;
  } catch {
    requested = null;
  }

  const session = await readSession();
  if (!session) {
    await clearSessionCookie();
    return json({ ok: false, location: "/login" }, 200);
  }

  const slug = slugFor(session.organizationId);
  try {
    const refreshed = await refreshCurrentSession(session);
    if (!refreshed) {
      await clearSessionCookie();
      return json({ ok: false, location: loginPath(slug, requested) }, 200);
    }
    return json({ ok: true, location: requested ?? (slug ? `/o/${slug}` : "/login") }, 200);
  } catch {
    await clearSessionCookie();
    return json({ ok: false, location: loginPath(slug, requested) }, 200);
  }
}

function slugFor(organizationId: string): string | null {
  const config = tryReadRuntimeConfig();
  return config ? slugForOrganizationId(config.organizations, organizationId) : null;
}

function loginPath(slug: string | null, returnTo: string | null): string {
  if (!slug) return "/login";
  const base = `/o/${slug}/login`;
  return returnTo && returnTo.startsWith(`/o/${slug}/`)
    ? `${base}?returnTo=${encodeURIComponent(returnTo)}`
    : base;
}

function json(body: unknown, status: number) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
