import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

/**
 * WCAG 2.2 AA on the real stylesheets: every text/background pair we render
 * at 4.5:1, focus rings and input boundaries at 3:1 (DS-011).
 */
const dir = join(process.cwd(), "src", "styles");

function blocks(css: string): Map<string, Record<string, string>> {
  const out = new Map<string, Record<string, string>>();
  const pattern = /([^{}]+)\{([^{}]*)\}/g;
  for (const match of css.matchAll(pattern)) {
    const selector = match[1].replace(/\/\*[\s\S]*?\*\//g, "").trim();
    const vars: Record<string, string> = {};
    for (const decl of match[2].matchAll(/--([a-z0-9-]+):\s*(#[0-9a-f]{6})\s*;/gi)) {
      vars[decl[1]] = decl[2].toLowerCase();
    }
    if (Object.keys(vars).length > 0) out.set(selector, { ...out.get(selector), ...vars });
  }
  return out;
}

function luminance(hex: string): number {
  const channel = (offset: number) => {
    const value = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const shared = blocks(readFileSync(join(dir, "tokens.css"), "utf8"));
const sharedLight = shared.get(":root") ?? {};
const sharedDark = shared.get(".dark") ?? {};

const TEXT_PAIRS: [string, string][] = [
  ["foreground", "background"],
  ["foreground", "card"],
  ["card-foreground", "card"],
  ["popover-foreground", "popover"],
  ["muted-foreground", "background"],
  ["muted-foreground", "card"],
  ["muted-foreground", "muted"],
  ["primary-foreground", "primary"],
  ["primary-foreground", "primary-hover"],
  ["primary", "card"],
  ["primary", "background"],
  ["secondary-foreground", "secondary"],
  ["accent-foreground", "accent"],
  ["foreground", "brand-canvas"],
  ["brand-on-scrim", "brand-scrim"],
  ["rail-foreground", "rail"],
  ["rail-active-foreground", "rail-active"],
  ["sidebar-foreground", "sidebar"],
  ["sidebar-primary-foreground", "sidebar-primary"],
  ["sidebar-accent-foreground", "sidebar-accent"],
  ["destructive", "card"],
  ["destructive", "background"],
  ["destructive-solid-foreground", "destructive"],
  ["success", "success-surface"],
  ["warning", "warning-surface"],
  ["info", "info-surface"],
  ["neutral", "neutral-surface"],
  ["destructive", "destructive-surface"],
  ["success", "card"],
  ["warning", "card"],
  ["info", "card"],
];

const NON_TEXT_PAIRS: [string, string][] = [
  ["ring", "background"],
  ["ring", "card"],
  ["input", "card"],
  ["input", "background"],
  ["rail-active", "rail"],
];

const themes = ["platform", "city-of-hope", "second-church-demo"] as const;

describe.each(themes)("%s theme contrast", (key) => {
  const css = blocks(readFileSync(join(dir, "themes", `${key}.css`), "utf8"));
  const modes = {
    light: { ...sharedLight, ...css.get(`[data-tenant="${key}"]`) },
    dark: { ...sharedDark, ...css.get(`[data-tenant="${key}"].dark`) },
  };

  for (const [mode, tokens] of Object.entries(modes)) {
    it(`${mode}: text pairs reach 4.5:1`, () => {
      const failures = TEXT_PAIRS.flatMap(([fg, bg]) => {
        expect(tokens[fg], `${mode} ${fg}`).toBeDefined();
        expect(tokens[bg], `${mode} ${bg}`).toBeDefined();
        const ratio = contrast(tokens[fg], tokens[bg]);
        return ratio >= 4.5 ? [] : [`${fg} on ${bg}: ${ratio.toFixed(2)}`];
      });
      expect(failures).toEqual([]);
    });

    it(`${mode}: focus ring and input boundary reach 3:1`, () => {
      const failures = NON_TEXT_PAIRS.flatMap(([fg, bg]) => {
        const ratio = contrast(tokens[fg], tokens[bg]);
        return ratio >= 3 ? [] : [`${fg} on ${bg}: ${ratio.toFixed(2)}`];
      });
      expect(failures).toEqual([]);
    });
  }
});

describe("contrast()", () => {
  it("matches known WCAG values", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 1);
    expect(contrast("#ffffff", "#ffffff")).toBeCloseTo(1, 5);
  });
});
