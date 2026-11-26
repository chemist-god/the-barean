const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Path segments that must never be treated as an organization slug. */
const RESERVED = new Set([
  "login",
  "api",
  "platform",
  "accept-invitation",
  "o",
  "_next",
]);

export class OrganizationMapError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "OrganizationMapError";
  }
}

export type OrganizationMap = ReadonlyMap<string, string>;

export function parseOrganizations(raw: string): OrganizationMap {
  const map = new Map<string, string>();
  const seenIds = new Set<string>();
  const entries = raw
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);

  if (entries.length === 0) {
    throw new OrganizationMapError("ORGANIZATIONS is empty.");
  }

  for (const entry of entries) {
    const separator = entry.indexOf("=");
    if (separator <= 0 || separator === entry.length - 1) {
      throw new OrganizationMapError(
        "ORGANIZATIONS entries must be slug=uuid.",
      );
    }
    const slug = entry.slice(0, separator).trim();
    const id = entry.slice(separator + 1).trim().toLowerCase();
    if (!isSlug(slug)) {
      throw new OrganizationMapError(`Invalid organization slug: ${slug}`);
    }
    if (!UUID.test(id)) {
      throw new OrganizationMapError(`Invalid organization id for ${slug}.`);
    }
    if (map.has(slug)) {
      throw new OrganizationMapError(`Duplicate organization slug: ${slug}`);
    }
    if (seenIds.has(id)) {
      throw new OrganizationMapError(
        `Duplicate organization id for ${slug}.`,
      );
    }
    map.set(slug, id);
    seenIds.add(id);
  }

  return map;
}

export function isSlug(slug: string): boolean {
  return (
    slug.length > 0 &&
    slug.length <= 100 &&
    SLUG.test(slug) &&
    !RESERVED.has(slug)
  );
}

export function organizationIdForSlug(
  organizations: OrganizationMap,
  slug: string,
): string | null {
  return organizations.get(slug) ?? null;
}

export function slugForOrganizationId(
  organizations: OrganizationMap,
  organizationId: string,
): string | null {
  const id = organizationId.toLowerCase();
  for (const [slug, mapped] of organizations) {
    if (mapped === id) return slug;
  }
  return null;
}
