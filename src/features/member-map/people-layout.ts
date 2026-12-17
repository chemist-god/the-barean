import Supercluster from "supercluster";

import type { MapPerson } from "./schemas";

/**
 * How people become marks on the map.
 *
 * People who share one point (a family at one pin, or everyone placed only by
 * their locality, who all sit on the locality's reference point) are a "spot".
 * Spots are clustered with supercluster so a dense town is a few face stacks,
 * not a thousand pins. A spot never splits by zooming, so it opens instead:
 * up to four faces side by side, more as a spider ring.
 */

export type Spot = {
  key: string;
  latitude: number;
  longitude: number;
  /** All exact pins, or all at a locality's reference point (drawn dashed: approximate). */
  precision: "EXACT" | "LOCALITY";
  people: MapPerson[];
  localityName: string | null;
};

/** Up to this many people at one spot are shown side by side; more open as a ring. */
export const SIDE_BY_SIDE = 4;

export function spotsOf(people: MapPerson[]): Spot[] {
  const spots = new Map<string, Spot>();
  for (const person of people) {
    // 6 decimals is the stored precision: identical coordinates are one place.
    const key = `${person.precision}:${person.latitude.toFixed(6)},${person.longitude.toFixed(6)}`;
    const spot = spots.get(key);
    if (spot) spot.people.push(person);
    else
      spots.set(key, {
        key,
        latitude: person.latitude,
        longitude: person.longitude,
        precision: person.precision,
        people: [person],
        localityName: person.precision === "LOCALITY" ? person.localityName : null,
      });
  }
  for (const spot of spots.values()) spot.people.sort((a, b) => a.fullName.localeCompare(b.fullName));
  return [...spots.values()];
}

type SpotProps = { spot: string; size: number; approximate: number };
type ClusterProps = { size: number; approximate: number };

export type SpotIndex = {
  index: Supercluster<SpotProps, ClusterProps>;
  spots: Map<string, Spot>;
};

export function indexSpots(spots: Spot[]): SpotIndex {
  const index = new Supercluster<SpotProps, ClusterProps>({
    radius: 56,
    maxZoom: 16,
    minPoints: 2,
    map: (p) => ({ size: p.size, approximate: p.approximate }),
    reduce: (acc, p) => {
      acc.size += p.size;
      acc.approximate += p.approximate;
    },
  });
  index.load(
    spots.map((spot) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [spot.longitude, spot.latitude] },
      properties: {
        spot: spot.key,
        size: spot.people.length,
        approximate: spot.precision === "LOCALITY" ? spot.people.length : 0,
      },
    })),
  );
  return { index, spots: new Map(spots.map((s) => [s.key, s])) };
}

export type Mark =
  | { kind: "spot"; id: string; longitude: number; latitude: number; spot: Spot }
  | {
      kind: "cluster";
      id: string;
      clusterId: number;
      longitude: number;
      latitude: number;
      size: number;
      approximate: number;
      /** First faces for the stack, in name order. */
      faces: MapPerson[];
    };

/** Marks to draw for a view. Cluster faces come from the cluster's first leaves. */
export function marksIn(
  { index, spots }: SpotIndex,
  bbox: [number, number, number, number],
  zoom: number,
): Mark[] {
  const marks: Mark[] = [];
  for (const feature of index.getClusters(bbox, Math.floor(zoom))) {
    const [longitude, latitude] = feature.geometry.coordinates;
    const props = feature.properties;
    if ("cluster" in props && props.cluster) {
      const clusterId = props.cluster_id as number;
      const faces: MapPerson[] = [];
      for (const leaf of index.getLeaves(clusterId, 3)) {
        const spot = spots.get((leaf.properties as SpotProps).spot);
        for (const person of spot?.people ?? []) if (faces.length < 3) faces.push(person);
      }
      marks.push({
        kind: "cluster",
        id: `c${clusterId}`,
        clusterId,
        longitude,
        latitude,
        size: (props as ClusterProps).size,
        approximate: (props as ClusterProps).approximate,
        faces,
      });
    } else {
      const spot = spots.get((props as SpotProps).spot);
      if (spot) marks.push({ kind: "spot", id: spot.key, longitude, latitude, spot });
    }
  }
  return marks;
}

/** Pixel offsets for a ring of `n` faces around a spot (spiderfy), widening with n. */
export function ringOffsets(n: number, faceSize = 36): [number, number][] {
  const gap = faceSize + 6;
  const radius = Math.max(gap, (gap * n) / (2 * Math.PI));
  return Array.from({ length: n }, (_, i) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / n;
    return [Math.round(Math.cos(angle) * radius), Math.round(Math.sin(angle) * radius)];
  });
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0][0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? "") : "";
  return (first + last).toUpperCase();
}
