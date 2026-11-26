import { NextResponse, type NextRequest } from "next/server";

import { returnPathFromReferer, safeReturnPath } from "@/lib/return-to";
import { tryReadRuntimeConfig } from "@/server/config";
import { slugForOrganizationId } from "@/server/organizations";
import { refreshCurrentSession } from "@/server/session";
import { clearSessionCookie, readSession } from "@/server/session-cookie";

export async function GET(request: NextRequest) {
  const requested = safeReturnPath(request.nextUrl.searchParams.get("returnTo"));
  const referer = returnPathFromReferer(
    request.headers.get("referer"),
    request.nextUrl.origin,
  );
  const session = await readSession();
  if (!session) {
    await clearSessionCookie();
    return noStore(request, "/login");
  }

  try {
    const refreshed = await refreshCurrentSession(session);
    if (!refreshed) {
      await clearSessionCookie();
      return noStore(request, loginPath(session.organizationId));
    }
    const fallback = homePath(refreshed.organizationId);
    return noStore(request, requested ?? referer ?? fallback);
  } catch {
    await clearSessionCookie();
    return noStore(request, "/login");
  }
}

function loginPath(organizationId: string): string {
  const config = tryReadRuntimeConfig();
  const slug = config
    ? slugForOrganizationId(config.organizations, organizationId)
    : null;
  return slug ? `/o/${slug}/login` : "/login";
}

function homePath(organizationId: string): string {
  const config = tryReadRuntimeConfig();
  const slug = config
    ? slugForOrganizationId(config.organizations, organizationId)
    : null;
  return slug ? `/o/${slug}` : "/login";
}

function noStore(request: NextRequest, path: string) {
  const response = NextResponse.redirect(new URL(path, request.url));
  response.headers.set("Cache-Control", "no-store");
  return response;
}
