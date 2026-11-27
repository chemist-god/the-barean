import { describe, expect, it } from "vitest";

import { membershipsPath, parseMembershipStatus } from "./schemas";

describe("membership list query", () => {
  it("defaults to the approval queue and accepts known statuses only", () => {
    expect(parseMembershipStatus(undefined)).toBe("PENDING");
    expect(parseMembershipStatus("active")).toBe("ACTIVE");
    expect(parseMembershipStatus("INACTIVE")).toBe("INACTIVE");
    expect(parseMembershipStatus("deleted")).toBe("PENDING");
  });

  it("builds the API path with status, limit and cursor", () => {
    expect(membershipsPath({ status: "PENDING" })).toBe("/api/v1/memberships?status=PENDING&limit=25");
    expect(membershipsPath({ status: "ACTIVE", cursor: "abc" })).toBe(
      "/api/v1/memberships?status=ACTIVE&limit=25&cursor=abc",
    );
  });
});
