/**
 * Region and district shapes for the member map: static files built by
 * scripts/build-map-areas.mjs from OCHA COD-AB (HDX, CC BY-IGO), served from
 * /geo. Regions load with the map; districts on first need.
 */

export type AreaProperties = {
  code: string;
  name: string;
  regionCode?: string;
  label: [number, number];
  bbox: [number, number, number, number];
};

export type AreaCollection = GeoJSON.FeatureCollection<GeoJSON.Polygon | GeoJSON.MultiPolygon, AreaProperties>;

export const AREA_ATTRIBUTION = "Boundaries: OCHA COD-AB Ghana (HDX), CC BY-IGO";

/**
 * Ghana with a generous margin: the map never pans far away, yet the whole
 * country still fits a tall or wide screen (MapLibre zooms in to respect it).
 */
export const GHANA_BOUNDS: [number, number, number, number] = [-7.5, 2, 5.5, 14];
export const GHANA_VIEW: [number, number, number, number] = [-3.3, 4.7, 1.2, 11.2];

const cache = new Map<string, Promise<AreaCollection>>();

export function loadAreas(kind: "regions" | "districts"): Promise<AreaCollection> {
  let pending = cache.get(kind);
  if (!pending) {
    pending = fetch(`/geo/ghana-${kind}.json`, { credentials: "same-origin" }).then((response) => {
      if (!response.ok) throw new Error(`areas ${response.status}`);
      return response.json() as Promise<AreaCollection>;
    });
    pending.catch(() => cache.delete(kind));
    cache.set(kind, pending);
  }
  return pending;
}

export type AreaIndex = {
  regions: Map<string, AreaProperties>;
  districts: Map<string, AreaProperties>;
};

export function indexAreas(regions: AreaCollection | null, districts: AreaCollection | null): AreaIndex {
  return {
    regions: new Map((regions?.features ?? []).map((f) => [f.properties.code, f.properties])),
    districts: new Map((districts?.features ?? []).map((f) => [f.properties.code, f.properties])),
  };
}

/** Areas whose name starts with, or has a word starting with, the term. Regions first. */
export function searchAreas(index: AreaIndex, term: string, limit = 6): (AreaProperties & { level: "region" | "district" })[] {
  const q = term.trim().toLowerCase();
  if (q.length < 2) return [];
  const matches = (name: string) => {
    const n = name.toLowerCase();
    return n.startsWith(q) ? 0 : n.split(/[\s-]+/).some((w) => w.startsWith(q)) ? 1 : -1;
  };
  const out: { area: AreaProperties & { level: "region" | "district" }; rank: number }[] = [];
  for (const area of index.regions.values()) {
    const rank = matches(area.name);
    if (rank >= 0) out.push({ area: { ...area, level: "region" }, rank });
  }
  for (const area of index.districts.values()) {
    const rank = matches(area.name);
    if (rank >= 0) out.push({ area: { ...area, level: "district" }, rank: rank + 2 });
  }
  return out
    .sort((a, b) => a.rank - b.rank || a.area.name.localeCompare(b.area.name))
    .slice(0, limit)
    .map((m) => m.area);
}

/** Whether a point lies inside a (multi)polygon: even-odd ray casting, holes included. */
export function containsPoint(geometry: GeoJSON.Polygon | GeoJSON.MultiPolygon, longitude: number, latitude: number): boolean {
  const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  let inside = false;
  for (const polygon of polygons) {
    for (const ring of polygon) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i];
        const [xj, yj] = ring[j];
        if (yi > latitude !== yj > latitude && longitude < ((xj - xi) * (latitude - yi)) / (yj - yi) + xi) inside = !inside;
      }
    }
  }
  return inside;
}
