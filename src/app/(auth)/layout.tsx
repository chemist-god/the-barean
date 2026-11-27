import type { Metadata } from "next";

import { AppDocument } from "@/components/shells/app-document";
import { platformBrand } from "@/config/tenants";

export const metadata: Metadata = {
  title: { default: "Sign in · Lampstand", template: "%s · Lampstand" },
  robots: { index: false, follow: false },
};

/** Root layout for platform-branded sign-in and invitation pages. */
export default function AuthRootLayout({ children }: { children: React.ReactNode }) {
  return <AppDocument brand={platformBrand}>{children}</AppDocument>;
}
