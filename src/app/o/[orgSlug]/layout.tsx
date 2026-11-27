import type { Metadata } from "next";

import { AppDocument } from "@/components/shells/app-document";
import { brandForSlug, platformBrand } from "@/config/tenants";
import { resolvePublicSlug } from "@/server/caller";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}): Promise<Metadata> {
  const { orgSlug } = await params;
  const brand = resolvePublicSlug(orgSlug) === "known" ? brandForSlug(orgSlug) : null;
  const name = brand?.displayName ?? "Lampstand";
  return {
    title: { default: name, template: `%s · ${name}` },
    robots: { index: false, follow: false },
  };
}

/**
 * Tenant root layout: its own <html> so moving between organizations (or to
 * the platform pages) is a full document load. The theme comes from the
 * code-owned brand registry for a configured slug, else the neutral platform
 * theme; never another tenant's brand.
 */
export default async function TenantRootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  const brand =
    resolvePublicSlug(orgSlug) === "known" ? (brandForSlug(orgSlug) ?? platformBrand) : platformBrand;
  return <AppDocument brand={brand}>{children}</AppDocument>;
}
