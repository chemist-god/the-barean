"use client";

import { usePathname } from "next/navigation";

/** Path below /o/[orgSlug], e.g. "/people/123" or "" for the home page. */
export function useOrgPath(orgSlug: string): string {
  const pathname = usePathname() ?? "";
  const prefix = `/o/${orgSlug}`;
  if (!pathname.startsWith(prefix)) return "";
  const rest = pathname.slice(prefix.length);
  return rest === "/" ? "" : rest;
}
