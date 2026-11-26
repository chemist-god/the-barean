import { describe, expect, it } from "vitest";
import { tenantKey } from "./tenant-key";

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
