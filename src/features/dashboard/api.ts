import "server-only";

import { cache } from "react";

import { apiRequest } from "@/server/api/client";

import { summarySchema } from "./schemas";

/** Deduplicated per request. 403 means none of the five figures is visible. */
export const organizationSummary = cache(() =>
  apiRequest("/api/v1/organization/summary", { schema: summarySchema }),
);
