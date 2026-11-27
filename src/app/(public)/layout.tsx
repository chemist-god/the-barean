import type { Metadata } from "next";

import { AppDocument } from "@/components/shells/app-document";
import { platformBrand } from "@/config/tenants";

export const metadata: Metadata = {
  title: { default: "Lampstand", template: "%s · Lampstand" },
  robots: { index: false, follow: false },
};

/** Root layout for platform-branded public pages. */
export default function PublicRootLayout({ children }: { children: React.ReactNode }) {
  return <AppDocument brand={platformBrand}>{children}</AppDocument>;
}
