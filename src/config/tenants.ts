/**
 * Tenant brand registry. The only place that knows tenant asset paths.
 *
 * Brand never grants access: it chooses colors, font, logo and imagery. The
 * route slug maps to a brand here and to an organization id in server env
 * (ORGANIZATIONS). Phase 5 moves this data into the platform console; the
 * shape is plain data so that is a storage change, not a component change.
 */

export type FontPreset = "plus-jakarta-sans" | "inter";
export type ThemeKey = "platform" | "city-of-hope" | "second-church-demo";

export type BrandImage = {
  src: string;
  width: number;
  height: number;
};

export type BrandLogo =
  | { kind: "image"; light: BrandImage; dark?: BrandImage; alt: string }
  | { kind: "initials"; initials: string };

export type TenantBrand = {
  /** `data-tenant`; selects a theme file in src/styles/themes. */
  theme: ThemeKey;
  displayName: string;
  shortName: string;
  font: FontPreset;
  logo: BrandLogo;
  /** Login and home banner. Decorative: the name is always shown as text. */
  hero: BrandImage | null;
};

export const platformBrand = {
  theme: "platform",
  displayName: "Lampstand",
  shortName: "Lampstand",
  font: "inter",
  logo: {
    kind: "image",
    light: { src: "/brand/platform/logo.svg", width: 168, height: 32 },
    dark: { src: "/brand/platform/logo-dark.svg", width: 168, height: 32 },
    alt: "Lampstand",
  },
  hero: null,
  mark: {
    light: { src: "/brand/platform/mark.svg", width: 32, height: 32 },
    dark: { src: "/brand/platform/mark-dark.svg", width: 32, height: 32 },
  },
} as const satisfies TenantBrand & { mark: { light: BrandImage; dark: BrandImage } };

/** Keyed by route slug. */
const tenants: Readonly<Record<string, TenantBrand>> = {
  "city-of-hope-demo": {
    theme: "city-of-hope",
    displayName: "City of Hope",
    shortName: "City of Hope",
    font: "plus-jakarta-sans",
    logo: {
      kind: "image",
      light: { src: "/brand/tenants/city-of-hope/logo/logo.webp", width: 196, height: 178 },
      alt: "City of Hope",
    },
    hero: {
      src: "/brand/tenants/city-of-hope/login/hero-desktop.webp",
      width: 1280,
      height: 556,
    },
  },
  "second-church-demo": {
    theme: "second-church-demo",
    displayName: "Second Church (demo)",
    shortName: "Second Church",
    font: "inter",
    logo: { kind: "initials", initials: "SC" },
    hero: null,
  },
};

/** A brand for a configured slug, or null. Never another tenant's brand. */
export function brandForSlug(slug: string): TenantBrand | null {
  return Object.hasOwn(tenants, slug) ? tenants[slug] : null;
}

/** Neutral fallback for a configured organization without a registered brand. */
export function fallbackBrand(name: string): TenantBrand {
  return {
    theme: "platform",
    displayName: name,
    shortName: name,
    font: "inter",
    logo: { kind: "initials", initials: initialsOf(name) },
    hero: null,
  };
}

export function initialsOf(name: string): string {
  const words = name
    .replace(/\(.*?\)/g, " ")
    .split(/\s+/)
    .filter((word) => /^[\p{L}\p{N}]/u.test(word));
  const letters = words.slice(0, 2).map((word) => word[0]!.toUpperCase());
  return letters.join("") || "?";
}
