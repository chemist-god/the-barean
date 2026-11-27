import "server-only";

import { cookies, headers } from "next/headers";

import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { TenantBrand } from "@/config/tenants";
import {
  parseThemePreference,
  serverModeClass,
  THEME_BOOT_SCRIPT,
  THEME_COOKIE,
} from "@/lib/theme";
import { fontVariables } from "@/styles/fonts";

import "@/app/globals.css";

/**
 * The <html> document for every root layout. Tenant theme, font preset and
 * color mode are resolved here on the server so the first paint is correct;
 * the only script before hydration is the nonce'd `system` mode check.
 */
export async function AppDocument({
  brand,
  children,
}: {
  brand: Pick<TenantBrand, "theme" | "font">;
  children: React.ReactNode;
}) {
  const [headerStore, cookieStore] = await Promise.all([headers(), cookies()]);
  const nonce = headerStore.get("x-nonce") ?? undefined;
  const preference = parseThemePreference(cookieStore.get(THEME_COOKIE)?.value);

  return (
    <html
      lang="en-GH"
      data-tenant={brand.theme}
      data-font={brand.font}
      data-mode={preference}
      className={`${serverModeClass(preference)} ${fontVariables}`}
      suppressHydrationWarning
    >
      {/* App Router root layout: a plain <head> is correct here (next/head is Pages Router). */}
      {/* eslint-disable-next-line @next/next/no-head-element */}
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-dvh">
        <TooltipProvider delayDuration={300}>{children}</TooltipProvider>
        <Toaster position="top-right" closeButton />
      </body>
    </html>
  );
}
