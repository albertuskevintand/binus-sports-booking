import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Sesuai PRD: Cache Components dimatikan supaya halaman yang membaca cookie
  // login selalu dirender ulang per request (data booking selalu terbaru).
  cacheComponents: false,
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
