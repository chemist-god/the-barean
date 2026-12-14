import { z } from "zod";

/** Mirrors the API's `localityKinds` (MP-2). */
export const LOCALITY_KINDS = ["CITY", "TOWN", "SUBURB", "QUARTER", "NEIGHBOURHOOD", "VILLAGE"] as const;
export type LocalityKind = (typeof LOCALITY_KINDS)[number];

export const regionSchema = z.object({ code: z.string(), name: z.string() });
export const districtSchema = z.object({ code: z.string(), regionCode: z.string(), name: z.string() });
export const localitySchema = z.object({
  id: z.string(),
  name: z.string(),
  kind: z.enum(LOCALITY_KINDS),
  regionCode: z.string(),
  regionName: z.string(),
  districtCode: z.string(),
  districtName: z.string(),
});

export const regionsSchema = z.object({ items: z.array(regionSchema) });
export const districtsSchema = z.object({ items: z.array(districtSchema) });
export const localitiesSchema = z.object({ items: z.array(localitySchema) });

export type Region = z.infer<typeof regionSchema>;
export type District = z.infer<typeof districtSchema>;
export type Locality = z.infer<typeof localitySchema>;

const KIND_LABELS: Record<LocalityKind, string> = {
  CITY: "City",
  TOWN: "Town",
  SUBURB: "Suburb",
  QUARTER: "Quarter",
  NEIGHBOURHOOD: "Neighbourhood",
  VILLAGE: "Village",
};

export function localityKindLabel(kind: LocalityKind): string {
  return KIND_LABELS[kind];
}

/** The API accepts 2–60 characters; shorter input searches nothing. */
export function normalizePlaceSearch(value: string): string | null {
  const trimmed = value.trim().replace(/\s+/g, " ");
  if (trimmed.length < 2 || trimmed.length > 60) return null;
  return trimmed;
}

/** Place codes as the API issues them (`GHA.004`, `GHA.004.012`). */
export function isPlaceCode(value: string): boolean {
  return /^GHA(\.\d{3}){1,2}$/.test(value);
}

export const PLACES_ATTRIBUTION =
  "Regions and districts: HDX COD-AB Ghana (OCHA). Localities: © OpenStreetMap contributors.";
