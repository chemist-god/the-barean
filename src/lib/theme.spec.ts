import { describe, expect, it } from "vitest";

import { parseThemePreference, serverModeClass, themeCookie } from "./theme";

describe("theme preference", () => {
  it("accepts only known values and defaults to system", () => {
    expect(parseThemePreference("dark")).toBe("dark");
    expect(parseThemePreference("light")).toBe("light");
    expect(parseThemePreference("<script>")).toBe("system");
    expect(parseThemePreference(undefined)).toBe("system");
  });

  it("renders an explicit mode on the server", () => {
    expect(serverModeClass("dark")).toBe("dark");
    expect(serverModeClass("system")).toBe("light");
  });

  it("writes a non-HttpOnly preference cookie, Secure on https", () => {
    expect(themeCookie("dark", true)).toBe(
      "theme=dark; Path=/; Max-Age=31536000; SameSite=Lax; Secure",
    );
    expect(themeCookie("light", false)).not.toContain("Secure");
  });
});
