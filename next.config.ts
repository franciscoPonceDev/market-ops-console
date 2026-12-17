import type { NextConfig } from "next";
import { securityHeaders } from "./src/lib/security-headers";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  experimental: {
    // Keeps Next and React from writing scripts into the page, so the policy can refuse them all.
    externalBrowserRuntime: true,
  },
  headers: async () => [
    {
      source: "/(.*)",
      headers: securityHeaders({
        dev: process.env.NODE_ENV === "development",
        sentryDsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
      }),
    },
  ],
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
