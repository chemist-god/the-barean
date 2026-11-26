import "server-only";

import { readRuntimeConfig } from "./config";

export class BackendRequestError extends Error {
  constructor() {
    super("Backend request failed");
    this.name = "BackendRequestError";
  }
}

type BackendResult = {
  status: number;
  body: unknown;
};

export async function backendFetch(
  path: string,
  init: {
    method: "GET" | "POST";
    body?: unknown;
    accessToken?: string;
    forwardedFor?: string | null;
    idempotencyKey?: string;
  },
): Promise<BackendResult> {
  const { backendUrl } = readRuntimeConfig();
  const url = apiUrl(backendUrl, path);
  const headers = new Headers();
  headers.set("accept", "application/json");
  if (init.body !== undefined) headers.set("content-type", "application/json");
  if (init.accessToken) headers.set("authorization", `Bearer ${init.accessToken}`);
  if (init.forwardedFor) headers.set("x-forwarded-for", init.forwardedFor);
  if (init.idempotencyKey) headers.set("idempotency-key", init.idempotencyKey);

  let response: Response;
  try {
    response = await fetch(url, {
      method: init.method,
      headers,
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      cache: "no-store",
    });
  } catch {
    throw new BackendRequestError();
  }

  if (response.status === 204) return { status: 204, body: null };
  const text = await response.text();
  if (!text) return { status: response.status, body: null };
  try {
    return { status: response.status, body: JSON.parse(text) as unknown };
  } catch {
    return { status: response.status, body: null };
  }
}

/** Leftmost address only, so a client cannot append extra hops. */
export function leftmostForwardedFor(value: string | null): string | null {
  if (!value) return null;
  const first = value.split(",")[0]?.trim() ?? "";
  if (!first || first.length > 64 || /[\s"]/.test(first)) return null;
  return first;
}

function apiUrl(backendUrl: string, path: string): URL {
  if (!path.startsWith("/api/v1/") || path.includes("..")) {
    throw new BackendRequestError();
  }
  return new URL(path, `${backendUrl}/`);
}
