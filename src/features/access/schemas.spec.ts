import { describe, expect, it } from "vitest";

import { holdersOfPreset, presetGrantsToCreate, type Access, type Preset } from "./schemas";

const grant = (action: string, unitId: string | null = null, revokedAt: string | null = null) => ({
  id: "11111111-1111-4111-8111-111111111111",
  action,
  unitId,
  source: "DIRECT" as const,
  sourceAssignmentId: null,
  grantedAt: "2026-11-01T00:00:00.000Z",
  grantedByUserId: null,
  revokedAt,
});
const account = (id: string, grants: ReturnType<typeof grant>[]): Access => ({
  id,
  userId: id,
  email: `${id}@example.invalid`,
  status: "ACTIVE",
  personId: null,
  createdAt: "2026-11-01T00:00:00.000Z",
  grants,
});
const clerk: Preset = {
  key: "PEOPLE_CLERK",
  label: "People clerk",
  description: "",
  actions: ["person.read", "person.create"],
};

describe("role preset helpers", () => {
  it("counts only live organization-wide grants as holding a preset", () => {
    const accounts = [
      account("a", [grant("person.read"), grant("person.create")]),
      account("b", [grant("person.read"), grant("person.create", "22222222-2222-4222-8222-222222222222")]),
      account("c", [grant("person.read"), grant("person.create", null, "2026-11-02T00:00:00.000Z")]),
    ];
    expect(holdersOfPreset(clerk, accounts).map((a) => a.id)).toEqual(["a"]);
  });

  it("lists the grants a preset would create", () => {
    expect(presetGrantsToCreate(clerk, account("x", [grant("person.read")]))).toEqual(["person.create"]);
    expect(presetGrantsToCreate(clerk, account("y", []))).toEqual(["person.read", "person.create"]);
  });
});
