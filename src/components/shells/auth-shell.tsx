import Image from "next/image";

import type { TenantBrand } from "@/config/tenants";
import { cn } from "@/lib/utils";

import { BrandLogo } from "./brand-logo";
import { ThemeToggle } from "./theme-toggle";

/**
 * Organization sign-in: the tenant hero (with a navy scrim for legible text)
 * beside the form card on wide screens, stacked on small screens. The hero is
 * decorative; the organization name is real text.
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
      <ThemeToggle className="absolute top-3 right-3 z-20 size-8 opacity-70 hover:opacity-100" />
      <aside
        className={cn(
          "relative isolate flex min-h-52 flex-col justify-end overflow-hidden px-6 py-6 sm:min-h-64 lg:min-h-dvh lg:px-12 lg:py-12",
          brand.hero ? "bg-brand-scrim" : "bg-brand-canvas",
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
          <span className="inline-flex w-fit rounded-xl bg-card p-2 shadow-subtle">
            <BrandLogo logo={brand.logo} name={brand.displayName} height={56} decorative priority />
          </span>
          <div className="flex flex-col gap-1">
            <p className="font-heading text-2xl font-bold tracking-tight lg:text-3xl">
              {brand.displayName}
            </p>
            <p className="hidden text-sm opacity-90 sm:block">
              People, membership and responsibilities in one place.
            </p>
          </div>
        </div>
      </aside>
      <div className="flex items-start justify-center bg-background px-4 py-8 sm:items-center sm:px-6 lg:py-12">
        <div className="flex w-full max-w-sm flex-col gap-6">
          <div className="flex flex-col gap-1.5">
            <h1 className="font-heading text-2xl font-semibold tracking-tight">{title}</h1>
            {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
          </div>
          <div className="rounded-xl border bg-card p-5 shadow-subtle sm:p-6">{children}</div>
          {footer ? <div className="text-sm text-muted-foreground">{footer}</div> : null}
        </div>
      </div>
    </div>
  );
}
