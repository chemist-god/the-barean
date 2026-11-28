import Image from "next/image";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { TenantBrand } from "@/config/tenants";

import { BrandLogo } from "./brand-logo";
import { ThemeToggle } from "./theme-toggle";

/**
 * Organization sign-in: the tenant hero fills the screen and one glass card
 * sits in the center. The organization name is the only heading. This screen
 * does not link to other organizations.
 */
export function AuthShell({
  brand,
  children,
}: {
  brand: TenantBrand;
  children: React.ReactNode;
}) {
  return (
    <main className="relative isolate flex min-h-dvh items-center justify-center px-4 py-10 sm:px-6">
      {brand.hero ? (
        <>
          <Image
            src={brand.hero.src}
            alt=""
            fill
            priority
            sizes="100vw"
            className="-z-20 object-cover"
          />
          <div aria-hidden className="absolute inset-0 -z-10 bg-brand-scrim/25" />
        </>
      ) : (
        <div aria-hidden className="absolute inset-0 -z-10 bg-muted" />
      )}
      <ThemeToggle
        variant="outline"
        className="absolute top-3 right-3 z-20 bg-card/80 backdrop-blur-md"
      />
      <Card className="w-full max-w-sm bg-card/60 shadow-overlay ring-white/40 backdrop-blur-2xl dark:bg-card/55 dark:ring-white/15">
        <CardHeader className="items-center">
          <div className="flex w-full flex-col items-center gap-2 text-center">
            <BrandLogo logo={brand.logo} name={brand.displayName} height={72} decorative priority />
            <CardTitle>
              <h1 className="font-[inherit] text-[length:inherit] leading-[inherit] font-semibold tracking-tight text-primary">
                {brand.displayName}
              </h1>
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent>{children}</CardContent>
      </Card>
    </main>
  );
}
