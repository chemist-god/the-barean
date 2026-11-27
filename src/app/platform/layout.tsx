import type { Metadata } from "next";

import { AppDocument } from "@/components/shells/app-document";
import { platformBrand } from "@/config/tenants";

export const metadata: Metadata = {
  title: { default: "Platform · Lampstand", template: "%s · Lampstand" },
  robots: { index: false, follow: false },
};

/** Platform console root. Its own document and theme; never tenant tokens. */
export default function PlatformRootLayout({ children }: { children: React.ReactNode }) {
  return <AppDocument brand={platformBrand}>{children}</AppDocument>;
}
