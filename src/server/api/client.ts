import "server-only";

import { randomUUID } from "node:crypto";

import type { z } from "zod";

import {
  BackendRequestError,
  backendFetch,
  backendText,
  type BackendMethod,
  type BackendTextResponse,
} from "../backend";
import { refreshCurrentSession } from "../session";
import { readSession } from "../session-cookie";
import { accessTokenNeedsRefresh } from "../session-expiry";
import {
  classifyResponse,
  unavailable,
  type ApiFailure,
  type ApiResult,
} from "./result";

export type ApiRequestOptions<T> = {
  method?: BackendMethod;
  body?: unknown;
  /** Runtime contract for the success body; null for 204 responses. */
  schema: z.ZodType<T> | null;
  /** Success statuses. Default: 200 for reads, 200/201 for writes. */
  expect?: readonly number[];
  /**
   * Writes carry one; pass a key to make a retry replay safely. Pass null for
   * exports: the API stores the response of a keyed request, and an export is
   * personal data that must not be kept there.
   */
  idempotencyKey?: string | null;
  /**
   * True only in Server Actions and Route Handlers, where the session cookie
   * can be rewritten. Server Components render the refresh gate instead.
   */
  canRefresh?: boolean;
};

const keyFor = (key: string | null | undefined) => (key === null ? undefined : (key ?? randomUUID()));

const unauthenticated: ApiFailure = {
  ok: false,
  kind: "unauthenticated",
  problem: null,
};

/**
 * The one typed client for the API. Every call is authenticated with the
 * caller's own token, carries no organization id (the API takes it from the
 * session), and returns a discriminated result instead of throwing.
 */
export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions<T>,
): Promise<ApiResult<T>> {
  const method = options.method ?? "GET";
  const isWrite = method !== "GET";
  const expect = options.expect ?? (isWrite ? [200, 201] : [200]);
  const idempotencyKey = isWrite ? keyFor(options.idempotencyKey) : undefined;

  let session = await readSession();
  if (!session) return unauthenticated;

  if (options.canRefresh && accessTokenNeedsRefresh(session.accessExpiresAt, Date.now())) {
    session = await refreshCurrentSession(session);
    if (!session) return unauthenticated;
  }

  const send = async (accessToken: string): Promise<ApiResult<T>> => {
    try {
      const response = await backendFetch(path, {
        method,
        body: options.body,
        accessToken,
        idempotencyKey,
      });
      return classifyResponse(response.status, response.body, options.schema, expect);
    } catch (error) {
      if (error instanceof BackendRequestError) return unavailable;
      throw error;
    }
  };

  const first = await send(session.accessToken);
  if (first.ok || first.kind !== "unauthenticated" || !options.canRefresh) return first;

  // The token expired between the check and the call: rotate once and replay
  // with the same Idempotency-Key so a write cannot apply twice.
  const refreshed = await refreshCurrentSession(session);
  if (!refreshed) return unauthenticated;
  return send(refreshed.accessToken);
}

export function apiGet<T>(path: string, schema: z.ZodType<T>, canRefresh = false) {
  return apiRequest(path, { schema, canRefresh });
}

/**
 * A CSV request (import upload or export download) with the same session,
 * refresh and replay rules as `apiRequest`. Failures are classified from
 * problem details; a success returns the raw response for the caller.
 */
export async function apiText(
  path: string,
  options: {
    method: BackendMethod;
    body?: { text: string; contentType: string } | { json: unknown };
    expect: readonly number[];
    /** Null for exports; see `ApiRequestOptions`. */
    idempotencyKey?: string | null;
  },
): Promise<{ ok: true; response: BackendTextResponse } | ApiFailure> {
  let session = await readSession();
  if (!session) return unauthenticated;
  if (accessTokenNeedsRefresh(session.accessExpiresAt, Date.now())) {
    session = await refreshCurrentSession(session);
    if (!session) return unauthenticated;
  }
  const idempotencyKey = keyFor(options.idempotencyKey);
  const send = async (accessToken: string) => {
    try {
      return await backendText(path, { ...options, accessToken, idempotencyKey });
    } catch (error) {
      if (error instanceof BackendRequestError) return null;
      throw error;
    }
  };
  let response = await send(session.accessToken);
  if (response?.status === 401) {
    const refreshed = await refreshCurrentSession(session);
    if (!refreshed) return unauthenticated;
    response = await send(refreshed.accessToken);
  }
  if (!response) return unavailable;
  if (options.expect.includes(response.status)) return { ok: true, response };
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(response.text);
  } catch {
    parsed = null;
  }
  const failure = classifyResponse(response.status, parsed, null, options.expect);
  return failure.ok ? unavailable : failure;
}
