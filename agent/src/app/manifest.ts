import type { MetadataRoute } from "next";

export const dynamic = "force-static";

// Lets agents add the app to their phone's home screen.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Hands Beyond Agent",
    short_name: "HB Agent",
    description: "Jobs, visits and earnings for Hands Beyond agents.",
    start_url: "/",
    display: "standalone",
    background_color: "#f5f1e8",
    theme_color: "#173326",
    icons: [{ src: "/icon.png", sizes: "any", type: "image/png" }],
  };
}
