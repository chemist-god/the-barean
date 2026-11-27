import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { brandForSlug, fallbackBrand, initialsOf, platformBrand } from "./tenants";

describe("tenant brand registry", () => {
  it("resolves configured slugs and refuses unknown or prototype keys", () => {
    expect(brandForSlug("city-of-hope-demo")?.theme).toBe("city-of-hope");
    expect(brandForSlug("second-church-demo")?.logo.kind).toBe("initials");
    expect(brandForSlug("unknown")).toBeNull();
    expect(brandForSlug("__proto__")).toBeNull();
    expect(brandForSlug("constructor")).toBeNull();
  });

  it("references only assets that exist and themes that have a stylesheet", () => {
    const brands = [platformBrand, brandForSlug("city-of-hope-demo")!, brandForSlug("second-church-demo")!];
    for (const brand of brands) {
      expect(existsSync(join(process.cwd(), "src", "styles", "themes", `${brand.theme}.css`))).toBe(
        true,
      );
      const css = readFileSync(join(process.cwd(), "src", "app", "globals.css"), "utf8");
      expect(css).toContain(`themes/${brand.theme}.css`);
      const images = [
        brand.hero,
        brand.logo.kind === "image" ? brand.logo.light : null,
        brand.logo.kind === "image" ? (brand.logo.dark ?? null) : null,
      ].filter((image) => image !== null);
      for (const image of images) {
        expect(existsSync(join(process.cwd(), "public", image!.src))).toBe(true);
      }
    }
  });

  it("falls back to initials in the neutral theme", () => {
    expect(fallbackBrand("Grace Chapel (demo)")).toMatchObject({
      theme: "platform",
      logo: { kind: "initials", initials: "GC" },
    });
    expect(initialsOf("")).toBe("?");
  });
});
