import { Inter, Plus_Jakarta_Sans } from "next/font/google";

import type { FontPreset } from "@/config/tenants";

/**
 * Code-owned font presets. next/font downloads them at build time and serves
 * them from this origin (no runtime request to Google; CSP font-src 'self').
 * Both variables are always present; `data-font` on <html> picks one.
 */
const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const fontVariables = `${plusJakartaSans.variable} ${inter.variable}`;

export const fontPresets: readonly FontPreset[] = ["plus-jakarta-sans", "inter"];
