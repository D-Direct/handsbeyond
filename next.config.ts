import type { NextConfig } from "next";

// The site is built as plain static pages (HTML files), so it can be hosted
// for free on Cloudflare Pages with no server. The build output goes to /out.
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
