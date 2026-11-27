import { describe, expect, it } from "vitest";

import { summarySchema } from "./schemas";

describe("organization summary contract", () => {
  it("keeps hidden sections as null, never 0", () => {
    const parsed = summarySchema.parse({
      people: null,
      memberships: { pending: 2, active: 5, inactive: 1 },
      units: null,
      access: null,
      assignments: null,
      generatedAt: "2026-11-27T10:00:00.000Z",
    });
    expect(parsed.people).toBeNull();
    expect(parsed.memberships?.pending).toBe(2);
  });

  it("rejects a malformed figure", () => {
    expect(
      summarySchema.safeParse({
        people: { total: -1 },
        memberships: null,
        units: null,
        access: null,
        assignments: null,
        generatedAt: "2026-11-27T10:00:00.000Z",
      }).success,
    ).toBe(false);
  });
});
