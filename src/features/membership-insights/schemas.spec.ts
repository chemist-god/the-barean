import { describe, expect, it } from "vitest";

import { activeFilterCount, filtersQuery, parseDirectoryFilters, parseReportParams, reportQuery } from "./schemas";

const UNIT = "44444444-4444-4444-8444-444444444444";

describe("directory filters from a URL", () => {
  it("keeps valid values and drops invalid ones", () => {
    const filters = parseDirectoryFilters({
      unitId: UNIT,
      gender: "female",
      membership: "active",
      sort: "nonsense",
      ageGroup: "  youth ",
      roleTitle: ["Deacon", "Pastor"],
    });
    expect(filters).toEqual({ unitId: UNIT, gender: "FEMALE", membership: "ACTIVE", ageGroup: "youth", roleTitle: "Deacon" });
  });

  it("drops a unit that is not a UUID", () => {
    expect(parseDirectoryFilters({ unitId: "../../admin" })).toEqual({});
  });

  it("leaves defaults out of the query string", () => {
    expect(filtersQuery({ membership: "ANY", sort: "name", gender: "MALE" })).toBe("gender=MALE");
    expect(filtersQuery({}, { cursor: "abc" })).toBe("cursor=abc");
  });

  it("counts active filters without search, sort or ANY", () => {
    expect(activeFilterCount({ membership: "ANY", sort: "recent", search: "kw", gender: "MALE", unitId: UNIT })).toBe(2);
  });
});

describe("report parameters from a URL", () => {
  it("keeps valid parameters only", () => {
    const params = parseReportParams({ from: "2026-01-01", to: "not-a-date", month: "12", unitId: "x" });
    expect(params.from).toBe("2026-01-01");
    expect(params.to).toBeUndefined();
    expect(params.unitId).toBeUndefined();
    expect(reportQuery(params)).toContain("from=2026-01-01");
  });
});
