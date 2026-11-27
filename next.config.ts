import type { NextConfig } from "next";

import { baselineSecurityHeaders } from "./src/lib/security-headers";

const production = process.env.NODE_ENV === "production";

/**
 * Cache Components is off on purpose: the per-request CSP nonce requires every
 * page to render dynamically, and Partial Prerendering (on by default with
 * Cache Components) is documented as incompatible with nonce-based CSP.
 * Tenant payloads are never cached by Next.js either way (`no-store`).
 */
const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  experimental: {
    // Multiple root layouts (platform vs tenant documents) need a global 404.
    globalNotFound: true,
    serverActions: {
      // Same-origin only. Add the public host here only when a proxy rewrites
      // Host without forwarding x-forwarded-host.
      allowedOrigins: [],
      bodySizeLimit: "100kb",
    },
  },
  images: {
    formats: ["image/avif", "image/webp"],
  },
  async headers() {
    const baseline = Object.entries(baselineSecurityHeaders(production)).map(
      ([key, value]) => ({ key, value }),
    );
    return [
      { source: "/:path*", headers: baseline },
      {
        source: "/api/:path*",
        headers: [{ key: "Cache-Control", value: "private, no-store" }],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
