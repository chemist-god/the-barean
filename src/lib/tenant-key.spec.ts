import { describe, expect, it } from "vitest";

import { normalizeSearch, tenantKey } from "./tenant-key";

describe("tenantKey", () => {
  it("prefixes every key with the organization and the session", () => {
    expect(tenantKey("org", "session", "people", "list")).toEqual([
      "org",
      "session",
      "people",
      "list",
    ]);
  });
});

describe("normalizeSearch", () => {
  it("collapses whitespace and ignores one-letter or overlong queries", () => {
    expect(normalizeSearch("  Ama   Mensah ")).toBe("Ama Mensah");
    expect(normalizeSearch("a")).toBeNull();
    expect(normalizeSearch("x".repeat(101))).toBeNull();
  });
});
