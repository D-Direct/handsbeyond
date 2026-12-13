import type { NextConfig } from "next";

// The agent app is built as plain static files (no server), like the website.
// Everything the app reads or changes goes straight to Supabase from the
// phone's browser, protected by the database's access rules.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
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
