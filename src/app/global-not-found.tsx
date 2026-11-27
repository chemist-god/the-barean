import type { Metadata } from "next";
import Link from "next/link";

import "./globals.css";

export const metadata: Metadata = {
  title: "Page not found · Lampstand",
};

/** Unmatched URLs across all root layouts. Platform theme, system mode. */
export default function GlobalNotFound() {
  return (
    <html lang="en-GH" data-tenant="platform" data-font="inter" className="light">
      <body className="flex min-h-dvh items-center justify-center bg-background px-4 font-sans text-foreground">
        <main className="flex max-w-md flex-col items-center gap-3 text-center">
          <p className="text-sm font-medium text-muted-foreground">404</p>
          <h1 className="text-2xl font-semibold tracking-tight">We couldn&apos;t find that page</h1>
          <p className="text-sm text-muted-foreground">Check the address, or start again from sign-in.</p>
          <Link
            href="/login"
            className="mt-2 inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
          >
            Go to sign in
          </Link>
        </main>
      </body>
    </html>
  );
}
