import type { z } from "zod";

/** RFC 9457 problem details with the API's stable extension members. */
export type Problem = {
  status: number;
  code: string;
  detail: string | null;
  correlationId: string | null;
  errors: string[];
};

export type ApiFailureKind =
  | "unauthenticated"
  | "session-inactive"
  | "forbidden"
  | "not-found"
  | "conflict"
  | "invalid"
  | "rate-limited"
  | "unavailable";

export type ApiFailure = {
  ok: false;
  kind: ApiFailureKind;
  problem: Problem | null;
};

export type ApiSuccess<T> = { ok: true; status: number; data: T };

export type ApiResult<T> = ApiSuccess<T> | ApiFailure;

const CODE = /^[A-Z][A-Z0-9_]{1,63}$/;

/** Reads only the documented members, bounded, and never trusts their shape. */
export function parseProblem(status: number, body: unknown): Problem {
  const record =
    body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const code =
    typeof record.code === "string" && CODE.test(record.code)
      ? record.code
      : fallbackCode(status);
  const detail =
    typeof record.detail === "string" ? record.detail.slice(0, 500) : null;
  const correlationId =
    typeof record.correlationId === "string" &&
    /^[A-Za-z0-9-]{1,64}$/.test(record.correlationId)
      ? record.correlationId
      : null;
  const errors = Array.isArray(record.errors)
    ? record.errors
        .filter((item): item is string => typeof item === "string")
        .slice(0, 20)
        .map((item) => item.slice(0, 300))
    : [];
  return { status, code, detail, correlationId, errors };
}

export function failureKind(status: number, code: string): ApiFailureKind {
  if (status === 401) {
    return code === "SESSION_INACTIVE" ? "session-inactive" : "unauthenticated";
  }
  if (status === 403) return "forbidden";
  if (status === 404) return "not-found";
  if (status === 409) return "conflict";
  if (status === 400 || status === 422) return "invalid";
  if (status === 429) return "rate-limited";
  return "unavailable";
}

/**
 * Turns an API response into a discriminated result. A success body that does
 * not match the expected schema is treated as unavailable, never passed on.
 */
export function classifyResponse<T>(
  status: number,
  body: unknown,
  schema: z.ZodType<T> | null,
  expected: readonly number[],
): ApiResult<T> {
  if (expected.includes(status)) {
    if (schema === null) return { ok: true, status, data: undefined as T };
    const parsed = schema.safeParse(body);
    if (parsed.success) return { ok: true, status, data: parsed.data };
    return { ok: false, kind: "unavailable", problem: null };
  }
  if (status >= 200 && status < 300) {
    return { ok: false, kind: "unavailable", problem: null };
  }
  const problem = parseProblem(status, body);
  return { ok: false, kind: failureKind(status, problem.code), problem };
}

export const unavailable: ApiFailure = {
  ok: false,
  kind: "unavailable",
  problem: null,
};

function fallbackCode(status: number): string {
  switch (status) {
    case 400:
      return "BAD_REQUEST";
    case 401:
      return "UNAUTHENTICATED";
    case 403:
      return "FORBIDDEN";
    case 404:
      return "NOT_FOUND";
    case 409:
      return "CONFLICT";
    case 422:
      return "VALIDATION_FAILED";
    case 429:
      return "RATE_LIMITED";
    default:
      return "UNAVAILABLE";
  }
}
