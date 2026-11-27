import { describe, expect, it } from "vitest";

import {
  directoryHref,
  parseCreatePerson,
  parseDirectoryQuery,
  peopleListPath,
} from "./people";

describe("people directory query", () => {
  it("drops a blank search and keeps a cursor", () => {
    expect(parseDirectoryQuery({ search: "  ", cursor: "abc" })).toEqual({
      ok: true,
      search: undefined,
      cursor: "abc",
    });
  });

  it("refuses an overlong search before calling the API", () => {
    expect(parseDirectoryQuery({ search: "a".repeat(101) })).toEqual({
      ok: false,
      message: "Search for a shorter name.",
    });
  });

  it("builds the list path without an organization id", () => {
    expect(peopleListPath({ search: "Ama Mensah" })).toBe(
      "/api/v1/people?search=Ama+Mensah&limit=25",
    );
    expect(directoryHref("city-of-hope-demo", { search: "Ama" })).toBe(
      "/o/city-of-hope-demo/people?search=Ama",
    );
  });
});

describe("create person input", () => {
  it("omits an empty phone and keeps the name", () => {
    expect(parseCreatePerson({ fullName: " Ama Mensah ", phone: "  " })).toEqual({
      ok: true,
      body: { fullName: "Ama Mensah" },
    });
  });

  it("refuses a phone with letters", () => {
    expect(parseCreatePerson({ fullName: "Ama Mensah", phone: "call me" }).ok).toBe(
      false,
    );
  });
});
