import type { Metadata, Viewport } from "next";
import { DM_Sans, DM_Serif_Display, Noto_Sans_Sinhala } from "next/font/google";
import { LangProvider } from "@/lib/i18n";
import { SessionProvider } from "@/lib/session";
import "./globals.css";

const dmSans = DM_Sans({ variable: "--font-dm-sans", subsets: ["latin"], display: "swap" });
const dmSerif = DM_Serif_Display({ variable: "--font-dm-serif", subsets: ["latin"], weight: "400", display: "swap" });
const sinhala = Noto_Sans_Sinhala({ variable: "--font-sinhala", subsets: ["sinhala"], weight: ["400", "600", "700"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "Hands Beyond Agent", template: "%s | Hands Beyond Agent" },
  description: "Jobs, visits and earnings for Hands Beyond agents.",
  applicationName: "Hands Beyond Agent",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "HB Agent", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#173326", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="si" className={`${dmSans.variable} ${dmSerif.variable} ${sinhala.variable}`}>
      <body className="font-sans">
        <LangProvider>
          <SessionProvider>
            <div className="mx-auto flex min-h-dvh max-w-md flex-col bg-ivory sm:border-x sm:border-line">{children}</div>
          </SessionProvider>
        </LangProvider>
      </body>
    </html>
  );
}
