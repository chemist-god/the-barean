import { describe, expect, it } from "vitest";

import { createPersonBody, createPersonInputSchema, peopleListPath } from "./schemas";

describe("people list path", () => {
  it("builds the API path without an organization id", () => {
    expect(peopleListPath({ search: "Ama Mensah" })).toBe("/api/v1/people?search=Ama+Mensah&limit=25");
    expect(peopleListPath({ cursor: "c", limit: 8 })).toBe("/api/v1/people?cursor=c&limit=8");
  });
});

describe("create person input", () => {
  it("omits an empty phone and trims the name", () => {
    const parsed = createPersonInputSchema.parse({ fullName: " Ama Mensah ", phone: "  " });
    expect(createPersonBody(parsed)).toEqual({ fullName: "Ama Mensah" });
  });

  it("refuses a phone with letters and an empty name", () => {
    expect(
      createPersonInputSchema.safeParse({ fullName: "Ama Mensah", phone: "call me" }).success,
    ).toBe(false);
    expect(createPersonInputSchema.safeParse({ fullName: " ", phone: "" }).success).toBe(false);
  });
});
