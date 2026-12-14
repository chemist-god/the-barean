import "server-only";

import { cache } from "react";

import { apiRequest } from "@/server/api/client";

import { districtsSchema, regionsSchema } from "./schemas";

/** Ghana's regions; the API answers 403 without `residence.update`. */
export const listRegions = cache(() => apiRequest("/api/v1/places/regions", { schema: regionsSchema }));

/** All 260 districts at once: small, and the form filters them by region. */
export const listDistricts = cache(() => apiRequest("/api/v1/places/districts", { schema: districtsSchema }));
