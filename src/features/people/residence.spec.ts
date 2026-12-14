import { describe, expect, it } from "vitest";

import {
  normalizeDigitalAddress,
  precisionLabel,
  residenceFormValues,
  residenceInputSchema,
  residencePatch,
  residencePatchBodySchema,
  residencePlace,
  residencePoint,
  residenceSchema,
  type Residence,
} from "./residence";

const empty: Residence = {
  personId: "7d0c0f0e-1b2a-4c3d-8e4f-5a6b7c8d9e0f",
  region: null,
  district: null,
  locality: null,
  localityText: null,
  streetAddress: null,
  landmark: null,
  directions: null,
  digitalAddress: null,
  point: null,
  mapHidden: false,
  precision: "NONE",
  updatedAt: null,
};

const osu: Residence = {
  ...empty,
  region: { code: "GHA.004", name: "Greater Accra" },
  district: { code: "GHA.004.012", name: "Korle Klottey Municipal" },
  locality: { id: "osm:node/102778320", name: "Osu", kind: "SUBURB" },
  landmark: "Blue gate",
  precision: "LOCALITY",
  updatedAt: "2026-12-14T10:00:00.000Z",
};

describe("digital address", () => {
  it.each([
    ["GA-123-4567", "GA-123-4567"],
    ["ga1234567", "GA-123-4567"],
    [" ak 039 5028 ", "AK-039-5028"],
    ["GE-10321-6789", "GE-10321-6789"],
  ])("normalizes %s like the API", (input, expected) => {
    expect(normalizeDigitalAddress(input)).toBe(expected);
  });

  it.each(["GA-1234567", "G-123-4567", "GA-123-4567-8", "GA12345678901"])("refuses %s", (input) => {
    expect(normalizeDigitalAddress(input)).toBeNull();
  });
});

describe("residence form", () => {
  it("round-trips the stored residence into form values", () => {
    expect(residenceFormValues(osu)).toMatchObject({
      regionCode: "GHA.004",
      districtCode: "GHA.004.012",
      localityId: "osm:node/102778320",
      landmark: "Blue gate",
      digitalAddress: "",
    });
    expect(residenceSchema.parse(osu)).toEqual(osu);
  });

  it("sends only changed fields, clearing with null and normalizing the digital address", () => {
    const values = { ...residenceFormValues(osu), landmark: "", digitalAddress: "ga1234567", directions: " Left " };
    expect(residencePatch(osu, values)).toEqual({
      landmark: null,
      digitalAddress: "GA-123-4567",
      directions: "Left",
    });
    expect(residencePatch(osu, residenceFormValues(osu))).toEqual({});
  });

  it("refuses a listed and a typed locality together, and malformed addresses", () => {
    const both = residenceInputSchema.safeParse({ ...residenceFormValues(osu), localityText: "Estate" });
    expect(both.success).toBe(false);
    const address = residenceInputSchema.safeParse({ ...residenceFormValues(empty), digitalAddress: "12345" });
    expect(address.success).toBe(false);
  });

  it("validates the patch body like the API", () => {
    expect(residencePatchBodySchema.safeParse({}).success).toBe(false);
    expect(residencePatchBodySchema.safeParse({ regionCode: "Accra" }).success).toBe(false);
    expect(residencePatchBodySchema.safeParse({ organizationId: "x", landmark: "Gate" }).success).toBe(false);
    expect(residencePatchBodySchema.safeParse({ localityId: null, localityText: "Estate" }).success).toBe(true);
  });
});

describe("residence display", () => {
  it("describes the place from the most precise layer up", () => {
    expect(residencePlace(osu)).toBe("Osu (suburb), Korle Klottey Municipal, Greater Accra");
    expect(residencePlace({ ...empty, region: osu.region, localityText: "Synthetic estate" })).toBe(
      "Synthetic estate, Greater Accra",
    );
    expect(residencePlace(empty)).toBeNull();
    expect(precisionLabel("DISTRICT")).toBe("Known to the district");
  });
});

describe("exact pin (MP-6b)", () => {
  it("accepts a point inside Ghana, rounded to 6 decimals, and refuses one outside", () => {
    expect(residencePoint(5.68612345678, -0.16771111)).toEqual({ latitude: 5.686123, longitude: -0.167711 });
    expect(residencePoint(6.2, 2.4)).toBeNull(); // Benin
    expect(residencePoint(12, -1)).toBeNull(); // Burkina Faso
    expect(residencePoint(Number.NaN, 0)).toBeNull();
  });

  it("sends a point, its removal or the hide flag, and nothing unexpected", () => {
    expect(residencePatchBodySchema.safeParse({ point: { latitude: 5.68, longitude: -0.16 } }).success).toBe(true);
    expect(residencePatchBodySchema.safeParse({ point: null }).success).toBe(true);
    expect(residencePatchBodySchema.safeParse({ mapHidden: true }).success).toBe(true);
    expect(residencePatchBodySchema.safeParse({ point: { latitude: 6.2, longitude: 2.4 } }).success).toBe(false);
    expect(residencePatchBodySchema.safeParse({ point: { latitude: 5.6, longitude: -0.2, source: "GPS" } }).success).toBe(false);
    expect(residencePatchBodySchema.safeParse({ mapHidden: "yes" }).success).toBe(false);
  });

  it("reads a pinned residence and labels its precision", () => {
    const pinned = { ...empty, point: { latitude: 5.68, longitude: -0.16, source: "PIN" }, precision: "EXACT" };
    expect(residenceSchema.parse(pinned).point?.source).toBe("PIN");
    expect(precisionLabel("EXACT")).toBe("Exact pin on the map");
  });
});
