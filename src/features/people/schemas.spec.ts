import { describe, expect, it } from "vitest";

import {
  changedFields,
  contactInputSchema,
  createPersonBody,
  createPersonInputSchema,
  detailsInputSchema,
  fullNameFromParts,
  identityInputSchema,
  peopleListPath,
  personDetailsPatchBodySchema,
  personPatchBodySchema,
} from "./schemas";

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

describe("profile edits (MP-1)", () => {
  const stored = { phone: "0200000000", alternatePhone: null, email: "ama@example.com" };

  it("sends only changed fields, with blanks as null", () => {
    expect(
      changedFields(stored, { phone: " 0200000000 ", alternatePhone: "0240000000", email: "" }),
    ).toEqual({ alternatePhone: "0240000000", email: null });
  });

  it("sends nothing when nothing changed or a blank stays blank", () => {
    expect(changedFields(stored, { phone: "0200000000", alternatePhone: "  ", email: "ama@example.com" })).toEqual(
      {},
    );
  });

  it("suggests a full name from the parts, never forcing it", () => {
    expect(fullNameFromParts({ givenName: " Ama ", middleNames: "", familyName: "Mensah" })).toBe("Ama Mensah");
    expect(fullNameFromParts({ givenName: "", middleNames: " ", familyName: "" })).toBeNull();
  });

  it("validates the identity and contact forms like the API", () => {
    const identity = { fullName: "Ama", givenName: "", middleNames: "", familyName: "", gender: "" };
    expect(identityInputSchema.safeParse(identity).success).toBe(true);
    expect(identityInputSchema.safeParse({ ...identity, fullName: " " }).success).toBe(false);
    expect(identityInputSchema.safeParse({ ...identity, gender: "OTHER" }).success).toBe(false);
    const contact = { phone: "", alternatePhone: "", email: "" };
    expect(contactInputSchema.safeParse(contact).success).toBe(true);
    expect(contactInputSchema.safeParse({ ...contact, email: "a@b" }).success).toBe(false);
    expect(contactInputSchema.safeParse({ ...contact, alternatePhone: "call me" }).success).toBe(false);
  });

  it("bounds the date of birth by today and 1900", () => {
    const schema = detailsInputSchema("2026-12-14");
    const ok = (dateOfBirth: string) =>
      schema.safeParse({ dateOfBirth, birthPlace: "", nationality: "" }).success;
    expect(ok("")).toBe(true);
    expect(ok("2026-12-14")).toBe(true);
    expect(ok("1900-01-01")).toBe(true);
    expect(ok("2026-12-15")).toBe(false);
    expect(ok("1899-12-31")).toBe(false);
    expect(ok("2001-02-29")).toBe(false);
  });

  it("builds strict patch bodies: at least one field, no full-name clearing, blanks to null", () => {
    expect(personPatchBodySchema.parse({ email: "", givenName: "Ama" })).toEqual({ email: null, givenName: "Ama" });
    expect(personPatchBodySchema.safeParse({}).success).toBe(false);
    expect(personPatchBodySchema.safeParse({ fullName: null }).success).toBe(false);
    expect(personPatchBodySchema.safeParse({ organizationId: "x" }).success).toBe(false);
    const details = personDetailsPatchBodySchema("2026-12-14");
    expect(details.parse({ nationality: "GH", birthPlace: null })).toEqual({ nationality: "GH", birthPlace: null });
    expect(details.safeParse({ dateOfBirth: "2999-01-01" }).success).toBe(false);
  });
});
