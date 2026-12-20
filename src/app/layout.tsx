import type { Metadata, Viewport } from "next";
import { DM_Sans, DM_Serif_Display } from "next/font/google";
import { site } from "@/config/site";
import "./globals.css";
import "@/styles/hb.css";

const dmSans = DM_Sans({ variable: "--font-dm-sans", subsets: ["latin"], display: "swap" });
const dmSerif = DM_Serif_Display({ variable: "--font-dm-serif", subsets: ["latin"], weight: "400", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  applicationName: site.name,
  twitter: { card: "summary" },
};

export const viewport: Viewport = { themeColor: "#173326" };

/**
 * The outer page frame. The header, footer and words come from the language
 * layouts: app/(en)/layout.tsx (English) and app/[lang]/layout.tsx (/si/, /ta/).
 * The <html lang> of Sinhala and Tamil pages is set after the build
 * (scripts/set-html-lang.mjs).
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${dmSans.variable} ${dmSerif.variable}`}>
      <body className="flex min-h-screen flex-col font-sans">{children}</body>
    </html>
  );
}
