import { describe, expect, it } from "vitest";

import {
  actorLabel,
  auditApiPath,
  auditPageHref,
  groupActions,
  parseAuditFilters,
  resourceHref,
} from "./schemas";

const ID = "11111111-1111-4111-8111-111111111111";

describe("parseAuditFilters", () => {
  it("keeps valid filters and defaults the period to 7 days", () => {
    expect(parseAuditFilters({})).toEqual({ period: 7 });
    expect(
      parseAuditFilters({ period: "120", action: "membership.", outcome: "DENIED", actor: ID }),
    ).toEqual({ period: 120, action: "membership.", outcome: "DENIED", actorUserId: ID });
  });

  it("drops anything the API would reject", () => {
    expect(
      parseAuditFilters({ period: "45", action: "DROP TABLE", outcome: "maybe", actor: "x", resourceType: "A-B" }),
    ).toEqual({ period: 7 });
  });
});

describe("audit paths", () => {
  it("builds the API query with cursor and the page URL without defaults", () => {
    expect(auditApiPath({ period: 30, action: "auth." }, "c1")).toBe(
      "/api/v1/audit?period=30&limit=50&action=auth.&cursor=c1",
    );
    expect(auditPageHref("hope", { period: 7 })).toBe("/o/hope/admin/audit");
    expect(auditPageHref("hope", { period: 14, outcome: "FAILED" })).toBe(
      "/o/hope/admin/audit?period=14&outcome=FAILED",
    );
  });
});

describe("audit presentation", () => {
  it("never invents an email", () => {
    expect(actorLabel({ userId: ID, email: "a@b.c" })).toBe("a@b.c");
    expect(actorLabel({ userId: ID, email: null })).toBe("Account 11111111");
    expect(actorLabel({ userId: null, email: null })).toBe("System or unknown");
  });

  it("links resources only when the caller can read them", () => {
    const all = () => true;
    const none = () => false;
    expect(resourceHref("o", { resourceType: "person", resourceId: ID, metadata: {} }, all)).toBe(`/o/o/people/${ID}`);
    expect(resourceHref("o", { resourceType: "person", resourceId: ID, metadata: {} }, none)).toBeNull();
    expect(
      resourceHref("o", { resourceType: "membership", resourceId: ID, metadata: { personId: ID } }, all),
    ).toBe(`/o/o/people/${ID}/membership`);
    expect(resourceHref("o", { resourceType: "membership", resourceId: ID, metadata: {} }, all)).toBeNull();
  });

  it("groups actions by domain", () => {
    expect(
      groupActions([
        { action: "membership.approve", description: "", source: "CATALOGUE" },
        { action: "auth.login", description: "", source: "SECURITY" },
        { action: "auth.logout", description: "", source: "SECURITY" },
      ]).map((g) => `${g.domain}:${g.items.length}`),
    ).toEqual(["auth:2", "membership:1"]);
  });
});
