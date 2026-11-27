import Image from "next/image";

import type { TenantBrand } from "@/config/tenants";
import { cn } from "@/lib/utils";

/**
 * Home banner: the tenant hero image under a navy scrim, greeting and
 * organization name as real text. Summary cards overlap its lower edge.
 */
export function HomeHero({
  brand,
  organizationName,
  email,
}: {
  brand: TenantBrand;
  organizationName: string;
  email: string;
}) {
  return (
    <section
      aria-labelledby="home-greeting"
      className={cn(
        "relative isolate overflow-hidden rounded-xl px-5 pt-8 pb-20 sm:px-8 sm:pt-10 sm:pb-24",
        brand.hero ? "bg-brand-scrim text-brand-on-scrim [--ring:var(--brand-on-scrim)]" : "bg-brand-canvas text-foreground",
      )}
    >
      {brand.hero ? (
        <>
          <Image
            src={brand.hero.src}
            alt=""
            fill
            priority
            sizes="(min-width: 1280px) 1200px, 100vw"
            className="-z-20 object-cover"
          />
          <div aria-hidden className="absolute inset-0 -z-10 bg-brand-scrim/70" />
        </>
      ) : null}
      <div className="flex max-w-2xl flex-col gap-1.5">
        <p className="text-sm font-medium opacity-90">Welcome back</p>
        <h1 id="home-greeting" className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">
          {organizationName}
        </h1>
        <p className="truncate text-sm opacity-90">Signed in as {email}</p>
      </div>
    </section>
  );
}
