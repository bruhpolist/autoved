import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Keep hydration independent of the dev WebSocket connection. Otherwise a
    // blocked HMR socket can leave the CRM visible but completely noninteractive.
    reactDebugChannel: false,
  },
  distDir:
    process.env.AUTOVED_BUILD_TARGET === "e2e"
      ? ".next-e2e"
      : process.env.AUTOVED_BUILD_TARGET === "verify"
        ? ".next-verify"
        : ".next",
  images: {
    // Authenticated media is served directly, never through the public optimizer cache.
    localPatterns: [{ pathname: "/images/**" }, { pathname: "/*.svg" }],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
