/**
 * Basemap for the member map (V04-ADR-047). OpenFreeMap for the pilot; when the
 * tiles are self-hosted, change these two values and nothing else. MapLibre
 * fetches the style, vector tiles, glyphs and sprites from this one origin, so
 * the CSP allows it in connect-src only, and only on workspace pages.
 */
export const MAP_STYLE_URL = "https://tiles.openfreemap.org/styles/positron";
/** Same origin, for the dark theme. */
export const MAP_STYLE_DARK_URL = "https://tiles.openfreemap.org/styles/dark";
export const MAP_TILE_ORIGIN = "https://tiles.openfreemap.org";

/**
 * Pages that may draw a map: every workspace page. Next.js navigates between
 * pages without reloading the document, so the CSP of the page a session
 * starts on also governs the map page it later opens; scoping by path breaks
 * that. Public pages (sign-in, platform) never get the tile origin.
 */
export function showsMap(pathname: string): boolean {
  return /^\/o\/[a-z0-9]+(?:-[a-z0-9]+)*\/(?!login(?:\/|$)).+/.test(pathname);
}
