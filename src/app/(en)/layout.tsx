import type { Metadata } from "next";
import { SiteShell, shellMetadata } from "@/components/SiteShell";

export const metadata: Metadata = shellMetadata("en");

/** English pages (the normal addresses, e.g. /about/). */
export default function EnglishLayout({ children }: { children: React.ReactNode }) {
  return <SiteShell lang="en">{children}</SiteShell>;
}
