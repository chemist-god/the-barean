/**
 * Area shading for the member map: one hue, light to dark (sequential), so a
 * darker area always means more people. Counts the API suppressed (1–4, sent
 * as null) share the lightest step and are labelled "<5"; areas with nobody
 * are not shaded at all, so "nobody" and "a few" never look the same.
 */

export const SHADE_STEPS = 5;

export type Shade = { step: number | null; label: string };

/**
 * Upper bounds of each step: equal steps of a round size (1, 2, 2.5 or 5 times
 * a power of ten), at least 5 people each, the last one reaching the largest count.
 */
export function shadeBreaks(max: number): number[] {
  if (max <= 0) return [];
  const raw = Math.max(max / SHADE_STEPS, 5);
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const scaled = raw / magnitude;
  const nice = scaled <= 1 ? 1 : scaled <= 2 ? 2 : scaled <= 2.5 ? 2.5 : scaled <= 5 ? 5 : 10;
  const size = nice * magnitude;
  return Array.from({ length: SHADE_STEPS }, (_, i) => Math.round(size * (i + 1)));
}

export function shadeOf(count: number | null | undefined, breaks: number[]): Shade {
  if (count === undefined || count === 0) return { step: null, label: "None" };
  if (count === null) return { step: 0, label: "<5" };
  const index = breaks.findIndex((upper) => count <= upper);
  return { step: index === -1 ? breaks.length - 1 : index, label: String(count) };
}

/* ------------------------------------------------------------------ colour */

type Rgb = [number, number, number];

export function parseColor(value: string): Rgb | null {
  const v = value.trim();
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(v);
  if (hex) {
    const h = hex[1].length === 3 ? [...hex[1]].map((c) => c + c).join("") : hex[1];
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as Rgb;
  }
  const rgb = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i.exec(v);
  return rgb ? [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])] : null;
}

const toHex = ([r, g, b]: Rgb) => `#${[r, g, b].map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`;

/**
 * Steps between the surface and the brand colour. The lightest step is still
 * clearly tinted (18%) so a shaded area reads against the basemap; the darkest
 * is the brand colour itself. In dark mode the same mix runs towards the dark
 * surface, so more people is always more colour, never less.
 */
export function shadeRamp(brand: string, surface: string, steps = SHADE_STEPS): string[] {
  const to = parseColor(brand) ?? [32, 110, 140];
  const from = parseColor(surface) ?? [255, 255, 255];
  return Array.from({ length: steps }, (_, i) => {
    const t = 0.18 + (0.82 * i) / Math.max(steps - 1, 1);
    return toHex(from.map((c, k) => c + (to[k] - c) * t) as Rgb);
  });
}
