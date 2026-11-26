import { describe, expect, it } from "vitest";

import type { Caller } from "../server/api-types";
import { navigationFor } from "./navigation";

function caller(grants: Caller["grants"]): Caller {
  return {
    userId: "11111111-1111-4111-8111-111111111111",
    email: "ada@example.invalid",
    sessionId: "22222222-2222-4222-8222-222222222222",
    personId: null,
    organization: {
      id: "33333333-3333-4333-8333-333333333333",
      slug: "city-of-hope-demo",
      name: "City of Hope (demo)",
    },
    grants,
    assignments: [],
  };
}

describe("navigationFor", () => {
  it("shows a screen only for an organization-wide grant", () => {
    const items = navigationFor(
      caller([
        { action: "person.read", unitId: null, source: "DIRECT" },
        {
          action: "unit.read",
          unitId: "44444444-4444-4444-8444-444444444444",
          source: "DIRECT",
        },
      ]),
      "city-of-hope-demo",
    );
    expect(items.map((item) => item.label)).toEqual(["Home", "People"]);
  });
});
