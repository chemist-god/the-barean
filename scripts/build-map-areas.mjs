#!/usr/bin/env node
/**
 * Builds the member map's static boundary files from the OCHA COD-AB release
 * for Ghana (HDX, CC BY-IGO), the same source as the backend's places data:
 *
 *   public/geo/ghana-regions.json    16 regions   {code, name, label, bbox}
 *   public/geo/ghana-districts.json  260 districts {code, name, regionCode, label, bbox}
 *
 * Usage: node scripts/build-map-areas.mjs <gha_admin1.geojson> <gha_admin2.geojson>
 *
 * Districts are simplified with mapshaper (2.5%, weighted, shared borders kept)
 * and regions are dissolved from them, so the two layers line up exactly.
 * Coordinates are rounded to 4 decimals (about 11 m), enough for shading.
 * Labels use mapshaper's inner point, so a label never falls outside its shape.
 * Downloaded files are data: this script only reads them.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const MAPSHAPER = "mapshaper@0.6.102";
const [admin1Path, admin2Path] = process.argv.slice(2);
if (!admin1Path || !admin2Path) {
  console.error("Usage: node scripts/build-map-areas.mjs <gha_admin1.geojson> <gha_admin2.geojson>");
  process.exit(2);
}

const out = resolve(dirname(fileURLToPath(import.meta.url)), "../public/geo");
const work = mkdtempSync(join(tmpdir(), "map-areas-"));
const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const npx = process.platform === "win32" ? "npx.cmd" : "npx";

function mapshaper(args) {
  execFileSync(npx, ["--yes", MAPSHAPER, ...args], { stdio: ["ignore", "ignore", "inherit"], shell: process.platform === "win32" });
}

try {
  const districtsRaw = join(work, "districts.json");
  const districtPoints = join(work, "dpoints.json");
  const regionsRaw = join(work, "regions.json");
  const regionPoints = join(work, "rpoints.json");

  // prettier-ignore
  mapshaper([resolve(admin2Path), "-filter-fields", "adm2_pcode,adm2_name,adm1_pcode",
    "-rename-fields", "code=adm2_pcode,name=adm2_name,regionCode=adm1_pcode",
    "-simplify", "weighted", "2.5%", "keep-shapes", "-clean",
    "-o", districtsRaw, "format=geojson", "precision=0.0001"]);
  // prettier-ignore
  mapshaper([districtsRaw, "-points", "inner", "-o", districtPoints, "format=geojson", "precision=0.0001"]);
  // prettier-ignore
  mapshaper([districtsRaw, "-dissolve", "regionCode", "-o", regionsRaw, "format=geojson", "precision=0.0001"]);
  // prettier-ignore
  mapshaper([regionsRaw, "-points", "inner", "-o", regionPoints, "format=geojson", "precision=0.0001"]);

  // Same correction as the backend's places data (scripts/reference/build-ghana-places.mjs).
  const regionNameCorrections = { "Northern East": "North East" };
  const regionNames = new Map(
    read(resolve(admin1Path)).features.map((f) => [
      f.properties.adm1_pcode,
      regionNameCorrections[f.properties.adm1_name] ?? f.properties.adm1_name,
    ]),
  );
  const labels = (path, key) =>
    new Map(read(path).features.map((f) => [f.properties[key], f.geometry.coordinates]));
  const districtLabels = labels(districtPoints, "code");
  const regionLabels = labels(regionPoints, "regionCode");

  const round = (n) => Math.round(n * 10000) / 10000;
  function bbox(geometry) {
    let [w, s, e, n] = [Infinity, Infinity, -Infinity, -Infinity];
    const rings = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
    for (const polygon of rings)
      for (const ring of polygon)
        for (const [x, y] of ring) {
          w = Math.min(w, x);
          s = Math.min(s, y);
          e = Math.max(e, x);
          n = Math.max(n, y);
        }
    return [w, s, e, n].map(round);
  }

  const attribution = "OCHA COD-AB Ghana (HDX), CC BY-IGO 3.0";
  const districts = read(districtsRaw).features.map((f) => ({
    type: "Feature",
    geometry: f.geometry,
    properties: {
      code: f.properties.code,
      name: f.properties.name,
      regionCode: f.properties.regionCode,
      label: districtLabels.get(f.properties.code),
      bbox: bbox(f.geometry),
    },
  }));
  const regions = read(regionsRaw).features.map((f) => {
    const code = f.properties.regionCode;
    const name = regionNames.get(code);
    if (!name) throw new Error(`No region name for ${code}`);
    return {
      type: "Feature",
      geometry: f.geometry,
      properties: { code, name, label: regionLabels.get(code), bbox: bbox(f.geometry) },
    };
  });
  if (regions.length !== 16 || districts.length !== 260)
    throw new Error(`Expected 16 regions and 260 districts, got ${regions.length} and ${districts.length}`);

  mkdirSync(out, { recursive: true });
  const write = (name, features) =>
    writeFileSync(
      join(out, name),
      JSON.stringify({
        type: "FeatureCollection",
        attribution,
        // Numeric ids in code order: MapLibre keys hover and selection state on them.
        features: features
          .sort((a, b) => a.properties.code.localeCompare(b.properties.code))
          .map((feature, i) => ({ ...feature, id: i + 1 })),
      }),
    );
  write("ghana-regions.json", regions);
  write("ghana-districts.json", districts);
  console.log(`Wrote ${regions.length} regions and ${districts.length} districts to ${out}`);
} finally {
  rmSync(work, { recursive: true, force: true });
}
