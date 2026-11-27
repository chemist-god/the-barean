import { describe, expect, it } from "vitest";

import type { Membership } from "./schemas";
import { currentMembership, membershipActions } from "./view-models";

const base = {
  personId: "11111111-1111-4111-8111-111111111111",
  memberCode: null,
  approvedAt: null,
  endedAt: null,
};
const m = (id: string, status: Membership["status"], startedAt: string): Membership => ({
  ...base,
  id,
  status,
  startedAt,
});

describe("currentMembership", () => {
  it("prefers the open relationship over older ended ones", () => {
    const items = [
      m("a", "INACTIVE", "2026-01-01T00:00:00.000Z"),
      m("b", "PENDING", "2026-05-01T00:00:00.000Z"),
    ];
    expect(currentMembership(items)?.id).toBe("b");
    expect(currentMembership([])).toBeNull();
    expect(currentMembership([items[0]])?.status).toBe("INACTIVE");
  });
});

describe("membershipActions", () => {
  const all = () => true;
  const none = () => false;
  it("offers Approve and End on a pending registration only with grants", () => {
    const pending = m("p", "PENDING", "2026-05-01T00:00:00.000Z");
    expect(membershipActions(pending, all)).toEqual(["approve", "end"]);
    expect(membershipActions(pending, none)).toEqual([]);
    expect(membershipActions(pending, (a) => a === "membership.manage")).toEqual(["end"]);
  });

  it("offers End on an active membership and Register when there is none", () => {
    expect(membershipActions(m("a", "ACTIVE", "2026-05-01T00:00:00.000Z"), all)).toEqual(["end"]);
    expect(membershipActions(null, all)).toEqual(["register"]);
    expect(membershipActions(m("i", "INACTIVE", "2026-05-01T00:00:00.000Z"), all)).toEqual([
      "register",
    ]);
  });
});
