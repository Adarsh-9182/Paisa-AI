import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  serverExternalPackages: ["@aws-sdk/client-s3", "@aws-sdk/s3-request-presigner"],
  experimental: {
    // Server Actions reject cross-origin POSTs whose Origin is not in this list.
    // This is Next.js's built-in CSRF defense for Server Actions.
    serverActions: {
      allowedOrigins: process.env.ALLOWED_ORIGINS?.split(",").map((o) => o.trim()) ?? [],
    },
  },
};

export default nextConfig;
