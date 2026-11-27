import { describe, expect, it } from "vitest";
import { z } from "zod";

import { classifyResponse, parseProblem } from "./result";

const schema = z.object({ id: z.string() });

describe("classifyResponse", () => {
  it("returns parsed data for an expected status", () => {
    expect(classifyResponse(200, { id: "a", extra: 1 }, schema, [200])).toEqual({
      ok: true,
      status: 200,
      data: { id: "a" },
    });
  });

  it("treats a malformed success body as unavailable", () => {
    expect(classifyResponse(200, { nope: true }, schema, [200])).toEqual({
      ok: false,
      kind: "unavailable",
      problem: null,
    });
  });

  it("maps problem+json to a failure kind with code and correlation id", () => {
    const result = classifyResponse(
      409,
      {
        type: "about:blank",
        title: "Conflict",
        status: 409,
        detail: "Membership is not pending",
        code: "MEMBERSHIP_NOT_PENDING",
        correlationId: "670358f4-6c92-4fd7-b596-897b69293244",
      },
      schema,
      [200],
    );
    expect(result).toMatchObject({
      ok: false,
      kind: "conflict",
      problem: {
        code: "MEMBERSHIP_NOT_PENDING",
        correlationId: "670358f4-6c92-4fd7-b596-897b69293244",
      },
    });
  });

  it("distinguishes an ended session from an expired token", () => {
    expect(
      classifyResponse(401, { code: "SESSION_INACTIVE" }, schema, [200]),
    ).toMatchObject({ kind: "session-inactive" });
    expect(classifyResponse(401, { code: "UNAUTHENTICATED" }, schema, [200])).toMatchObject({
      kind: "unauthenticated",
    });
    expect(classifyResponse(403, null, schema, [200])).toMatchObject({ kind: "forbidden" });
    expect(classifyResponse(404, null, schema, [200])).toMatchObject({ kind: "not-found" });
    expect(classifyResponse(422, null, schema, [200])).toMatchObject({ kind: "invalid" });
    expect(classifyResponse(429, null, schema, [200])).toMatchObject({ kind: "rate-limited" });
    expect(classifyResponse(503, null, schema, [200])).toMatchObject({ kind: "unavailable" });
  });

  it("accepts an empty 204 without a schema", () => {
    expect(classifyResponse(204, null, null, [204])).toMatchObject({ ok: true, status: 204 });
  });
});

describe("parseProblem", () => {
  it("ignores malformed members", () => {
    expect(
      parseProblem(422, {
        code: "<script>",
        correlationId: "not valid!",
        errors: ["fullName: Required", 4, { x: 1 }],
      }),
    ).toEqual({
      status: 422,
      code: "VALIDATION_FAILED",
      detail: null,
      correlationId: null,
      errors: ["fullName: Required"],
    });
  });
});
