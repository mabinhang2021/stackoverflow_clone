import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "avatars.githubusercontent.com",
        port: "",
      },
    ],
  },

  turbopack: {
    resolveAlias: {
      net: { browser: "./lib/stubs/empty.ts" },
      tls: { browser: "./lib/stubs/empty.ts" },
    },
  },
};

export default nextConfig;
