import { z } from "zod";

import { LOCALITY_KINDS, localityKindLabel } from "../places/schemas";

/** Mirrors `residenceResponse` (MP-2, MP-6b, `residence.read`). */
export const RESIDENCE_PRECISIONS = ["EXACT", "LOCALITY", "DISTRICT", "REGION", "NONE"] as const;
export type ResidencePrecision = (typeof RESIDENCE_PRECISIONS)[number];

const named = z.object({ code: z.string(), name: z.string() });

export const residenceSchema = z.object({
  personId: z.uuid(),
  region: named.nullable(),
  district: named.nullable(),
  locality: z.object({ id: z.string(), name: z.string(), kind: z.enum(LOCALITY_KINDS) }).nullable(),
  localityText: z.string().nullable(),
  streetAddress: z.string().nullable(),
  landmark: z.string().nullable(),
  directions: z.string().nullable(),
  digitalAddress: z.string().nullable(),
  /** Exact point set on the map (layer 4); cleared by the API when the place changes. */
  point: z.object({ latitude: z.number(), longitude: z.number(), source: z.enum(["PIN"]) }).nullable(),
  /** "Hide from the map": still counted in area totals, never shown as a point. */
  mapHidden: z.boolean(),
  precision: z.enum(RESIDENCE_PRECISIONS),
  updatedAt: z.iso.datetime().nullable(),
});

export type Residence = z.infer<typeof residenceSchema>;

const DIGITAL_ADDRESS = /^[A-Z]{2}-\d{3,5}-\d{4}$/;

/**
 * Same rule as the API: any case; dashes where they belong, or none at all
 * (`GA1234567` becomes `GA-123-4567`). Returns null when it cannot be read.
 */
export function normalizeDigitalAddress(value: string): string | null {
  const trimmed = value.trim();
  const typed = trimmed.toUpperCase().replace(/\s+/g, trimmed.includes("-") ? "" : "-");
  const parts = /^([A-Z]{2})(\d{3,5})(\d{4})$/.exec(typed);
  const formatted = parts ? `${parts[1]}-${parts[2]}-${parts[3]}` : typed;
  return DIGITAL_ADDRESS.test(formatted) ? formatted : null;
}

const text = (max: number, label: string) => z.string().trim().max(max, `Use a shorter ${label}.`);

export const residenceInputSchema = z
  .object({
    regionCode: z.string(),
    districtCode: z.string(),
    localityId: z.string(),
    localityText: text(120, "locality name"),
    streetAddress: text(200, "street address"),
    landmark: text(200, "landmark"),
    directions: text(500, "description"),
    digitalAddress: z
      .string()
      .trim()
      .refine((value) => value === "" || normalizeDigitalAddress(value) !== null, "Use the form GA-123-4567."),
  })
  .refine((v) => !(v.localityId && v.localityText.trim()), {
    path: ["localityText"],
    message: "Choose a listed locality or type one, not both.",
  });

export type ResidenceInput = z.infer<typeof residenceInputSchema>;
export type ResidencePatch = Partial<Record<keyof ResidenceInput, string | null>>;

/** Ghana's extent, as the API checks it (RESIDENCE_POINT_INVALID outside). */
export const GHANA_EXTENT = { south: 4.5, north: 11.3, west: -3.4, east: 1.3 } as const;

export type ResidencePoint = { latitude: number; longitude: number };
/** The map part of a residence: the exact pin and "hide from the map". */
export type ResidenceMapPatch = { point?: ResidencePoint | null; mapHidden?: boolean };

/** A point the API will accept: inside Ghana, rounded to 6 decimals (about 11 cm). */
export function residencePoint(latitude: number, longitude: number): ResidencePoint | null {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  if (latitude < GHANA_EXTENT.south || latitude > GHANA_EXTENT.north) return null;
  if (longitude < GHANA_EXTENT.west || longitude > GHANA_EXTENT.east) return null;
  const round = (n: number) => Math.round(n * 1e6) / 1e6;
  return { latitude: round(latitude), longitude: round(longitude) };
}

export function residenceFormValues(residence: Residence): ResidenceInput {
  return {
    regionCode: residence.region?.code ?? "",
    districtCode: residence.district?.code ?? "",
    localityId: residence.locality?.id ?? "",
    localityText: residence.localityText ?? "",
    streetAddress: residence.streetAddress ?? "",
    landmark: residence.landmark ?? "",
    directions: residence.directions ?? "",
    digitalAddress: residence.digitalAddress ?? "",
  };
}

/** Only what differs from the stored residence; "" clears. */
export function residencePatch(residence: Residence, values: ResidenceInput): ResidencePatch {
  const current = residenceFormValues(residence);
  const patch: ResidencePatch = {};
  for (const key of Object.keys(values) as (keyof ResidenceInput)[]) {
    let value: string | null = values[key].trim() === "" ? null : values[key].trim();
    if (key === "digitalAddress" && value) value = normalizeDigitalAddress(value) ?? value;
    if (value !== (current[key] === "" ? null : current[key])) patch[key] = value;
  }
  return patch;
}

const placeCode = z.string().regex(/^GHA(\.\d{3}){1,2}$/);
const clearable = <T extends z.ZodType<string>>(schema: T) => schema.nullable().optional();

/** Body of PATCH /people/{id}/residence; strict, at least one field. */
export const residencePatchBodySchema = z
  .strictObject({
    regionCode: clearable(placeCode),
    districtCode: clearable(placeCode),
    localityId: clearable(z.string().min(1).max(40)),
    localityText: clearable(z.string().trim().min(1).max(120)),
    streetAddress: clearable(z.string().trim().min(1).max(200)),
    landmark: clearable(z.string().trim().min(1).max(200)),
    directions: clearable(z.string().trim().min(1).max(500)),
    digitalAddress: clearable(z.string().regex(DIGITAL_ADDRESS)),
    point: z
      .strictObject({
        latitude: z.number().min(GHANA_EXTENT.south).max(GHANA_EXTENT.north),
        longitude: z.number().min(GHANA_EXTENT.west).max(GHANA_EXTENT.east),
      })
      .nullable()
      .optional(),
    mapHidden: z.boolean().optional(),
  })
  .refine((body) => Object.keys(body).length > 0, "Nothing to save.");

/** "Osu (suburb), Korle Klottey Municipal, Greater Accra", or null when nothing is known. */
export function residencePlace(residence: Residence): string | null {
  const locality = residence.locality
    ? `${residence.locality.name} (${localityKindLabel(residence.locality.kind).toLowerCase()})`
    : residence.localityText;
  const parts = [locality, residence.district?.name, residence.region?.name].filter(Boolean);
  return parts.length ? parts.join(", ") : null;
}

const PRECISION_LABELS: Record<ResidencePrecision, string> = {
  EXACT: "Exact pin on the map",
  LOCALITY: "Known to the locality",
  DISTRICT: "Known to the district",
  REGION: "Known to the region",
  NONE: "Not recorded",
};

export function precisionLabel(precision: ResidencePrecision): string {
  return PRECISION_LABELS[precision];
}
