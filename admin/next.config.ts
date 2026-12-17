import path from "node:path";
import type { NextConfig } from "next";

// The admin app is built as plain static files (no server), like the website.
// Everything the app reads or changes goes straight to Supabase from the
// admin's browser, protected by the database's access rules.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  turbopack: {
    // This app has its own package-lock.json inside the main repo; pin the
    // root here so Next.js doesn't warn about "multiple lockfiles".
    root: path.resolve(__dirname),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
