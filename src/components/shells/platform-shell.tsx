import Link from "next/link";

import { platformBrand } from "@/config/tenants";

import { BrandLogo } from "./brand-logo";
import { ThemeToggle } from "./theme-toggle";

/** Lampstand platform pages: central sign-in chooser, invitations, /platform. */
export function PlatformShell({
  children,
  label,
}: {
  children: React.ReactNode;
  label?: string;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="flex h-16 items-center justify-between gap-3 border-b bg-card px-4 sm:px-6">
        <Link href="/login" className="flex items-center gap-3 rounded-lg">
          <BrandLogo logo={platformBrand.logo} name={platformBrand.displayName} height={28} />
          {label ? (
            <span className="hidden border-l pl-3 text-sm font-medium text-muted-foreground sm:inline">
              {label}
            </span>
          ) : null}
        </Link>
        <ThemeToggle />
      </header>
      <main id="main" className="flex flex-1 flex-col">
        {children}
      </main>
    </div>
  );
}
