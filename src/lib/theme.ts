/**
 * Viewer color-mode preference. Not sensitive and not tenant data: it lives
 * in a plain cookie so the server can render the right class before paint.
 */
export type ThemePreference = "light" | "dark" | "system";

export const THEME_COOKIE = "theme";

export function parseThemePreference(value: string | null | undefined): ThemePreference {
  return value === "light" || value === "dark" || value === "system" ? value : "system";
}

/** Class rendered on the server. `system` starts light; the head script corrects it. */
export function serverModeClass(preference: ThemePreference): "light" | "dark" {
  return preference === "dark" ? "dark" : "light";
}

/**
 * Runs before first paint (nonce'd inline script). Only reads
 * `prefers-color-scheme` when the preference is `system`.
 */
export const THEME_BOOT_SCRIPT =
  "(function(){try{var d=document.documentElement;if(d.getAttribute('data-mode')!=='system')return;" +
  "var m=window.matchMedia('(prefers-color-scheme: dark)').matches;" +
  "d.classList.toggle('dark',m);d.classList.toggle('light',!m);}catch(e){}})();";

export function themeCookie(preference: ThemePreference, secure: boolean): string {
  return `${THEME_COOKIE}=${preference}; Path=/; Max-Age=31536000; SameSite=Lax${secure ? "; Secure" : ""}`;
}
