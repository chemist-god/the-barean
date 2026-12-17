import { describe, expect, it } from "vitest";

import { containsPoint, indexAreas, searchAreas, type AreaCollection } from "./areas";
import { parseColor, shadeBreaks, shadeOf, shadeRamp } from "./choropleth";
import { indexSpots, initials, marksIn, ringOffsets, spotsOf } from "./people-layout";
import {
  boundsSchema,
  covers,
  fetchBounds,
  mapQuery,
  MAXIMUM_BOUNDS_SPAN,
  parseMapFilters,
  type MapPerson,
} from "./schemas";

const person = (name: string, lat: number, lng: number, precision: MapPerson["precision"] = "EXACT"): MapPerson => ({
  personId: crypto.randomUUID(),
  fullName: name,
  memberCode: null,
  status: null,
  latitude: lat,
  longitude: lng,
  precision,
  localityName: precision === "LOCALITY" ? "Madina" : null,
  districtCode: "GHA.004.003",
  regionCode: "GHA.004",
});

describe("area shading", () => {
  it("never shades nobody, and puts suppressed counts on the lightest step", () => {
    const breaks = shadeBreaks(120);
    expect(breaks).toHaveLength(5);
    expect(shadeOf(undefined, breaks)).toEqual({ step: null, label: "None" });
    expect(shadeOf(0, breaks)).toEqual({ step: null, label: "None" });
    expect(shadeOf(null, breaks)).toEqual({ step: 0, label: "<5" });
    expect(shadeOf(120, breaks).step).toBe(4);
    expect(shadeOf(6, breaks).step).toBe(0);
  });

  it("has increasing breaks with at least 5 people per step", () => {
    for (const max of [1, 7, 26, 140, 980, 12_345]) {
      const breaks = shadeBreaks(max);
      expect(breaks[0]).toBeGreaterThanOrEqual(5);
      for (let i = 1; i < breaks.length; i++) expect(breaks[i]).toBeGreaterThan(breaks[i - 1]);
      expect(breaks.at(-1)).toBeGreaterThanOrEqual(max);
    }
    expect(shadeBreaks(0)).toEqual([]);
  });

  it("runs from the surface towards the brand colour, in light and dark", () => {
    const light = shadeRamp("#206e8c", "#ffffff").map((c) => parseColor(c)!);
    const dark = shadeRamp("#79bdd5", "#0a1118").map((c) => parseColor(c)!);
    expect(light.at(-1)).toEqual([0x20, 0x6e, 0x8c]);
    expect(dark.at(-1)).toEqual([0x79, 0xbd, 0xd5]);
    // Light mode gets darker, dark mode gets lighter: always towards the brand colour.
    expect(light[0][0]).toBeGreaterThan(light[4][0]);
    expect(dark[0][0]).toBeLessThan(dark[4][0]);
    expect(parseColor("rgb(1, 2, 3)")).toEqual([1, 2, 3]);
    expect(parseColor("#abc")).toEqual([0xaa, 0xbb, 0xcc]);
    expect(parseColor("oklch(0.5 0.1 200)")).toBeNull();
  });
});

describe("people layout", () => {
  it("groups people at one point into a spot, apart from approximate ones at the same place", () => {
    const spots = spotsOf([
      person("Kofi Mensah", 5.6865, -0.1677),
      person("Ama Mensah", 5.6865, -0.1677),
      person("Yaw Boateng", 5.6865, -0.1677, "LOCALITY"),
      person("Esi Owusu", 5.6, -0.2),
    ]);
    expect(spots).toHaveLength(3);
    const family = spots.find((s) => s.people.length === 2)!;
    expect(family.people.map((p) => p.fullName)).toEqual(["Ama Mensah", "Kofi Mensah"]);
    expect(spots.find((s) => s.precision === "LOCALITY")?.localityName).toBe("Madina");
  });

  it("clusters nearby spots when zoomed out and separates them when zoomed in", () => {
    const people = [person("A A", 5.6, -0.2), person("B B", 5.6005, -0.2005), person("C C", 5.6, -0.2, "LOCALITY")];
    const index = indexSpots(spotsOf(people));
    const box: [number, number, number, number] = [-0.5, 5.4, 0, 5.8];
    const far = marksIn(index, box, 11);
    expect(far).toHaveLength(1);
    expect(far[0]).toMatchObject({ kind: "cluster", size: 3, approximate: 1 });
    if (far[0].kind === "cluster") expect(far[0].faces).toHaveLength(3);
    const near = marksIn(index, box, 18);
    expect(near.filter((m) => m.kind === "spot")).toHaveLength(3);
  });

  it("opens a ring that grows with the number of faces", () => {
    expect(ringOffsets(5)).toHaveLength(5);
    const radius = (n: number) => Math.hypot(...ringOffsets(n)[0]);
    expect(radius(20)).toBeGreaterThan(radius(5));
    expect(initials("ama  serwaa  owusu")).toBe("AO");
    expect(initials("Kofi")).toBe("K");
    expect(initials("  ")).toBe("?");
  });
});

describe("bounds", () => {
  it("never asks for more than the API allows, and covers the view", () => {
    for (const view of [
      { west: -0.3, south: 5.5, east: -0.1, north: 5.7 },
      { west: -0.9, south: 5.1, east: 0.4, north: 6.3 },
      { west: -2, south: 5, east: 1, north: 8 },
    ]) {
      const box = fetchBounds(view);
      expect(box.east - box.west).toBeLessThanOrEqual(MAXIMUM_BOUNDS_SPAN);
      expect(box.north - box.south).toBeLessThanOrEqual(MAXIMUM_BOUNDS_SPAN);
      expect(boundsSchema.safeParse(box).success).toBe(true);
    }
    const view = { west: -0.3, south: 5.5, east: -0.1, north: 5.7 };
    expect(covers(fetchBounds(view), view)).toBe(true);
    // A small pan stays inside the fetched box; no new request.
    expect(covers(fetchBounds(view), { west: -0.28, south: 5.52, east: -0.08, north: 5.72 })).toBe(true);
  });

  it("refuses inverted, too large and non-numeric boxes", () => {
    expect(boundsSchema.safeParse({ west: 1, south: 5, east: 0, north: 6 }).success).toBe(false);
    expect(boundsSchema.safeParse({ west: -2, south: 5, east: 0, north: 6 }).success).toBe(false);
    expect(boundsSchema.safeParse({ west: "x", south: 5, east: 0, north: 6 }).success).toBe(false);
  });
});

describe("map filters", () => {
  it("drop search and sort, keep includeSubunits=false only with a unit", () => {
    const unit = "0b6c4a2e-1f3d-4c5e-9a7b-2d8e6f0a1b3c";
    expect(parseMapFilters({ search: "ama", sort: "name", gender: "female" })).toEqual({ gender: "FEMALE" });
    const own = parseMapFilters({ unitId: unit, includeSubunits: "false" });
    expect(own).toEqual({ unitId: unit, includeSubunits: false });
    expect(mapQuery(own)).toBe(`unitId=${unit}&includeSubunits=false`);
    expect(parseMapFilters({ includeSubunits: "false" })).toEqual({});
    expect(mapQuery({ membership: "ANY" })).toBe("");
  });
});

describe("area search", () => {
  const collection = (features: { code: string; name: string; regionCode?: string }[]): AreaCollection => ({
    type: "FeatureCollection",
    features: features.map((p) => ({
      type: "Feature",
      geometry: { type: "Polygon", coordinates: [] },
      properties: { ...p, label: [0, 0], bbox: [0, 0, 1, 1] },
    })),
  });

  it("finds regions before districts, by name or word start", () => {
    const index = indexAreas(
      collection([
        { code: "GHA.004", name: "Greater Accra" },
        { code: "GHA.001", name: "Ashanti" },
      ]),
      collection([
        { code: "GHA.004.012", name: "Accra Metropolitan", regionCode: "GHA.004" },
        { code: "GHA.004.003", name: "Adenta", regionCode: "GHA.004" },
      ]),
    );
    expect(searchAreas(index, "accra").map((a) => a.code)).toEqual(["GHA.004", "GHA.004.012"]);
    expect(searchAreas(index, "ad")[0]).toMatchObject({ code: "GHA.004.003", level: "district" });
    expect(searchAreas(index, "a")).toEqual([]);
  });
});

describe("point in district", () => {
  it("finds a point inside a polygon, outside it and inside a hole", () => {
    const square: GeoJSON.Polygon = {
      type: "Polygon",
      coordinates: [
        [[0, 0], [4, 0], [4, 4], [0, 4], [0, 0]],
        [[1, 1], [2, 1], [2, 2], [1, 2], [1, 1]],
      ],
    };
    expect(containsPoint(square, 3, 3)).toBe(true);
    expect(containsPoint(square, 5, 3)).toBe(false);
    expect(containsPoint(square, 1.5, 1.5)).toBe(false);
    const multi: GeoJSON.MultiPolygon = { type: "MultiPolygon", coordinates: [[square.coordinates[0]], [[[10, 10], [11, 10], [11, 11], [10, 10]]]] };
    expect(containsPoint(multi, 10.8, 10.2)).toBe(true);
  });
});
