import Image from "next/image";
import { preload } from "react-dom";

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
  if (brand.hero) {
    preload(brand.hero.src, { as: "image", fetchPriority: "high" });
  }

  return (
    <main
      className="relative isolate flex min-h-dvh items-center justify-center px-4 py-10 sm:px-6"
      style={brand.hero ? { backgroundColor: "#947e68" } : undefined}
    >
      {brand.hero ? (
        <Image
          src={brand.hero.src}
          alt=""
          fill
          priority
          unoptimized
          className="-z-20 object-cover"
        />
      ) : (
        <div aria-hidden className="absolute inset-0 -z-10 bg-muted" />
      )}
      <ThemeToggle
        variant="outline"
        className="absolute top-3 right-3 z-20 bg-card/80 backdrop-blur-md"
      />
      <Card className="w-full max-w-sm bg-white/55 text-card-foreground shadow-overlay ring-white/70 backdrop-blur-2xl backdrop-saturate-150 dark:bg-card/45 dark:ring-white/20">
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
