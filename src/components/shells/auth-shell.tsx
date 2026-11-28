import Image from "next/image";

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { TenantBrand } from "@/config/tenants";
import { cn } from "@/lib/utils";

import { BrandLogo } from "./brand-logo";
import { ThemeToggle } from "./theme-toggle";

/**
 * Organization sign-in: a muted hero beside one auth card on wide screens,
 * stacked on small screens. The hero is decorative; the organization name
 * and the card title are real text.
 */
export function AuthShell({
  brand,
  title,
  description,
  children,
  footer,
}: {
  brand: TenantBrand;
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="relative grid min-h-dvh lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <aside
        className={cn(
          "relative isolate flex min-h-52 flex-col justify-end overflow-hidden px-6 py-6 sm:min-h-64 lg:min-h-dvh lg:px-12 lg:py-12",
          brand.hero ? "bg-brand-scrim" : "bg-muted",
        )}
      >
        {brand.hero ? (
          <>
            <Image
              src={brand.hero.src}
              alt=""
              fill
              priority
              sizes="(min-width: 1024px) 55vw, 100vw"
              className="-z-20 object-cover"
            />
            <div aria-hidden className="absolute inset-0 -z-10 bg-brand-scrim/70" />
          </>
        ) : null}
        <div
          className={cn(
            "flex max-w-lg flex-col gap-4",
            brand.hero ? "text-brand-on-scrim [--ring:var(--brand-on-scrim)]" : "text-foreground",
          )}
        >
          <span className="inline-flex w-fit rounded-full bg-card/80 p-2">
            <BrandLogo logo={brand.logo} name={brand.displayName} height={56} decorative priority />
          </span>
          <div className="flex flex-col gap-0.5">
            <p className="font-heading text-2xl font-semibold tracking-tight lg:text-3xl">
              {brand.displayName}
            </p>
            <p
              className={cn(
                "hidden text-sm sm:block",
                brand.hero ? "text-brand-on-scrim/90" : "text-muted-foreground",
              )}
            >
              People, membership and responsibilities in one place.
            </p>
          </div>
        </div>
      </aside>
      <main className="flex items-start justify-center bg-muted/30 px-4 py-8 sm:items-center sm:px-6 lg:py-12">
        {/* Positioned against the page grid (top right); part of the main region for landmarks. */}
        <ThemeToggle variant="outline" className="absolute top-3 right-3 z-20 bg-card" />
        <Card className="w-full max-w-sm">
          <CardHeader>
            <CardTitle>
              <h1 className="font-heading text-xl font-semibold tracking-tight">
                {title}
              </h1>
            </CardTitle>
            {description ? <CardDescription>{description}</CardDescription> : null}
          </CardHeader>
          <CardContent>{children}</CardContent>
          {footer ? <CardFooter className="text-muted-foreground">{footer}</CardFooter> : null}
        </Card>
      </main>
    </div>
  );
}
