import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  headers: () => [
    {
      source: "/:path*",
      headers: [
        // Other sites cannot put this app in a frame to trick people into clicking.
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(self), geolocation=(), microphone=(self)" },
      ],
    },
  ],
};

export default nextConfig;
