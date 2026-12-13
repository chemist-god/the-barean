import "server-only";

import { headers } from "next/headers";

import { forwardedClientIp } from "./client-ip";
import { readRuntimeConfig } from "./config";

export class BackendRequestError extends Error {
  constructor() {
    super("Backend request failed");
    this.name = "BackendRequestError";
  }
}

export type BackendMethod = "GET" | "POST" | "PUT" | "PATCH";

export type BackendResponse = {
  status: number;
  body: unknown;
};

const TIMEOUT_MS = 15_000;

/**
 * Raw transport to the API. Server only; the browser never reaches the API.
 * Every call is `no-store`: tenant payloads never enter a Next.js cache.
 */
export async function backendFetch(
  path: string,
  init: {
    method: BackendMethod;
    body?: unknown;
    accessToken?: string;
    idempotencyKey?: string;
  },
): Promise<BackendResponse> {
  const config = readRuntimeConfig();
  const url = apiUrl(config.backendUrl, path);
  const outgoing = new Headers();
  outgoing.set("accept", "application/json, application/problem+json");
  if (init.body !== undefined) outgoing.set("content-type", "application/json");
  if (init.accessToken) outgoing.set("authorization", `Bearer ${init.accessToken}`);
  if (init.idempotencyKey) outgoing.set("idempotency-key", init.idempotencyKey);
  const clientIp = await currentClientIp(config.trustedProxyHops);
  if (clientIp) outgoing.set("x-forwarded-for", clientIp);

  let response: Response;
  try {
    response = await fetch(url, {
      method: init.method,
      headers: outgoing,
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(TIMEOUT_MS),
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

export type BackendTextResponse = {
  status: number;
  contentType: string;
  text: string;
  headers: { contentDisposition: string | null; rowCount: string | null };
};

/**
 * Raw transport for CSV: a text body in (an import file) or a text body out
 * (an export). Same rules as `backendFetch`: server only, never cached.
 */
export async function backendText(
  path: string,
  init: {
    method: BackendMethod;
    body?: { text: string; contentType: string } | { json: unknown };
    accessToken: string;
    idempotencyKey?: string;
  },
): Promise<BackendTextResponse> {
  const config = readRuntimeConfig();
  const url = apiUrl(config.backendUrl, path);
  const outgoing = new Headers();
  outgoing.set("accept", "text/csv, application/json, application/problem+json");
  outgoing.set("authorization", `Bearer ${init.accessToken}`);
  if (init.idempotencyKey) outgoing.set("idempotency-key", init.idempotencyKey);
  let body: string | undefined;
  if (init.body && "text" in init.body) {
    outgoing.set("content-type", init.body.contentType);
    body = init.body.text;
  } else if (init.body) {
    outgoing.set("content-type", "application/json");
    body = JSON.stringify(init.body.json);
  }
  const clientIp = await currentClientIp(config.trustedProxyHops);
  if (clientIp) outgoing.set("x-forwarded-for", clientIp);
  let response: Response;
  try {
    response = await fetch(url, {
      method: init.method,
      headers: outgoing,
      body,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(60_000),
    });
    return {
      status: response.status,
      contentType: (response.headers.get("content-type") ?? "").split(";")[0]!.trim(),
      text: await response.text(),
      headers: {
        contentDisposition: response.headers.get("content-disposition"),
        rowCount: response.headers.get("x-row-count"),
      },
    };
  } catch {
    throw new BackendRequestError();
  }
}

async function currentClientIp(trustedHops: number): Promise<string | null> {
  if (trustedHops < 1) return null;
  try {
    const store = await headers();
    return forwardedClientIp(store.get("x-forwarded-for"), trustedHops);
  } catch {
    return null;
  }
}

function apiUrl(backendUrl: string, path: string): URL {
  if (!path.startsWith("/api/v1/") || path.includes("..") || path.includes("//")) {
    throw new BackendRequestError();
  }
  return new URL(path, `${backendUrl}/`);
}
