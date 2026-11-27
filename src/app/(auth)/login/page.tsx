import { ArrowRightIcon, Building2Icon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";

import { StateBlock } from "@/components/patterns/states";
import { BrandLogo } from "@/components/shells/brand-logo";
import { PlatformShell } from "@/components/shells/platform-shell";
import { brandForSlug, fallbackBrand } from "@/config/tenants";
import { tryReadRuntimeConfig } from "@/server/config";

export const metadata: Metadata = { title: "Choose your organization" };

/**
 * Central chooser. Lists only organizations configured for this deployment
 * (server env), with names from the code-owned brand registry. No database
 * lookup and no account information before sign-in.
 */
export default async function LoginChooserPage() {
  await connection();
  const config = tryReadRuntimeConfig();
  const slugs = config ? [...config.organizations.keys()] : [];

  return (
    <PlatformShell>
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center gap-6 px-4 py-10">
        <div className="flex flex-col gap-1.5">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">Sign in</h1>
          <p className="text-sm text-muted-foreground">
            Choose the organization you were invited to.
          </p>
        </div>
        {slugs.length === 0 ? (
          <StateBlock icon={Building2Icon} title="No organizations are configured" role="status">
            An operator needs to finish setting up this deployment.
          </StateBlock>
        ) : (
          <ul className="flex flex-col gap-3">
            {slugs.map((slug) => {
              const brand = brandForSlug(slug) ?? fallbackBrand(slug);
              return (
                <li key={slug}>
                  <Link
                    href={`/o/${slug}/login`}
                    className="group flex items-center gap-4 rounded-xl border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-accent"
                  >
                    <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-card">
                      <BrandLogo logo={brand.logo} name={brand.displayName} height={40} decorative />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate font-medium">{brand.displayName}</span>
                      <span className="truncate text-xs text-muted-foreground">/o/{slug}</span>
                    </span>
                    <ArrowRightIcon
                      className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                      aria-hidden
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </PlatformShell>
  );
}
