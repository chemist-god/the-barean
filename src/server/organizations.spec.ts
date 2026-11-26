import { describe, expect, it } from "vitest";
import {
  OrganizationMapError,
  organizationIdForSlug,
  parseOrganizations,
  slugForOrganizationId,
} from "./organizations";

const HOPE = "11111111-1111-4111-8111-111111111111";
const SECOND = "22222222-2222-4222-8222-222222222222";

describe("parseOrganizations", () => {
  it("maps a slug to an organization id", () => {
    const map = parseOrganizations(`city-of-hope-demo=${HOPE}`);
    expect(organizationIdForSlug(map, "city-of-hope-demo")).toBe(HOPE);
    expect(slugForOrganizationId(map, HOPE.toUpperCase())).toBe(
      "city-of-hope-demo",
    );
  });

  it("accepts several comma-separated organizations", () => {
    const map = parseOrganizations(
      `city-of-hope-demo=${HOPE}, second-church-demo=${SECOND}`,
    );
    expect(map.size).toBe(2);
    expect(organizationIdForSlug(map, "second-church-demo")).toBe(SECOND);
  });

  it("rejects an empty map, reserved slugs, duplicates, and bad ids", () => {
    expect(() => parseOrganizations("  ")).toThrow(OrganizationMapError);
    expect(() => parseOrganizations(`login=${HOPE}`)).toThrow(
      /Invalid organization slug/,
    );
    expect(() => parseOrganizations(`api=${HOPE}`)).toThrow(
      OrganizationMapError,
    );
    expect(() => parseOrganizations(`_next=${HOPE}`)).toThrow(
      OrganizationMapError,
    );
    expect(() =>
      parseOrganizations(`city-of-hope-demo=${HOPE}, city-of-hope-demo=${SECOND}`),
    ).toThrow(/Duplicate organization slug/);
    expect(() =>
      parseOrganizations(`city-of-hope-demo=${HOPE}, other=${HOPE}`),
    ).toThrow(/Duplicate organization id/);
    expect(() => parseOrganizations("city-of-hope-demo=not-a-uuid")).toThrow(
      /Invalid organization id/,
    );
    expect(() => parseOrganizations(`City-Of-Hope=${HOPE}`)).toThrow(
      OrganizationMapError,
    );
  });
});
