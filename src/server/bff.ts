import "server-only";

import { NextResponse, type NextRequest } from "next/server";

import type { ApiFailure } from "./api/result";
import { checkActionTenant } from "./action-support";
import { isSameOriginRequest } from "./origin";

/** JSON from a BFF route: private, never cached. */
export function bffJson(body: unknown, status: number) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store", Vary: "Cookie" },
  });
}

export function failureStatus(kind: ApiFailure["kind"]): number {
  switch (kind) {
    case "forbidden":
      return 403;
    case "unauthenticated":
    case "session-inactive":
      return 401;
    case "not-found":
      return 404;
    case "conflict":
      return 409;
    case "rate-limited":
      return 429;
    case "invalid":
      return 422;
    default:
      return 502;
  }
}

/** The failure as the browser sees it: kind, stable code and correlation id only. */
export function bffFailure(failure: ApiFailure) {
  return bffJson(
    {
      kind: failure.kind,
      code: failure.problem?.code ?? null,
      correlationId: failure.problem?.correlationId ?? null,
    },
    failureStatus(failure.kind),
  );
}

/**
 * Same session and slug checks as a Server Action; for writes also the
 * same-origin check that Server Actions get from Next.js. It never authorizes.
 */
export async function guardBff(request: NextRequest, orgSlug: string, write: boolean) {
  if (
    write &&
    !isSameOriginRequest({
      method: request.method,
      origin: request.headers.get("origin"),
      secFetchSite: request.headers.get("sec-fetch-site"),
      host: request.headers.get("host"),
    })
  ) {
    return bffJson({ kind: "forbidden", code: null, correlationId: null }, 403);
  }
  const denied = await checkActionTenant(orgSlug);
  if (denied) {
    return bffJson({ kind: denied.kind, code: null, correlationId: null }, denied.kind === "mismatch" ? 403 : 401);
  }
  return null;
}

/** A PDF download answer. `fileName` is built by this server, never taken from the request. */
export function pdfDownload(file: Uint8Array<ArrayBuffer>, fileName: string, rowCount: number) {
  return new NextResponse(file, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${fileName.replace(/[^A-Za-z0-9._-]/g, "-")}"`,
      "Cache-Control": "private, no-store",
      "X-Row-Count": String(rowCount),
      Vary: "Cookie",
    },
  });
}

/** A CSV download answer: the file name the API chose, or a safe default. */
export function csvDownload(text: string, disposition: string | null, rowCount: string | null, fallback: string) {
  const match = disposition ? /filename="([A-Za-z0-9._-]{1,120})"/.exec(disposition) : null;
  return new NextResponse(text, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${match?.[1] ?? fallback}"`,
      "Cache-Control": "private, no-store",
      "X-Row-Count": rowCount && /^\d+$/.test(rowCount) ? rowCount : "",
      Vary: "Cookie",
    },
  });
}
