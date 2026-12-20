import type { Metadata } from "next";
import { Noto_Sans_Sinhala, Noto_Sans_Tamil } from "next/font/google";
import { SiteShell, shellMetadata } from "@/components/SiteShell";
import { asLang, prefixedLangs } from "@/i18n/config";

// Sinhala and Tamil letters (DM Sans has none). Loaded only on /si/ and /ta/ pages.
const notoSi = Noto_Sans_Sinhala({ variable: "--font-noto-si", subsets: ["sinhala"], display: "swap", preload: false });
const notoTa = Noto_Sans_Tamil({ variable: "--font-noto-ta", subsets: ["tamil"], display: "swap", preload: false });

export const dynamicParams = false;

export function generateStaticParams() {
  return prefixedLangs.map((lang) => ({ lang }));
}

type Props = { children: React.ReactNode; params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  return shellMetadata(asLang((await params).lang));
}

/** Sinhala (/si/...) and Tamil (/ta/...) pages. */
export default async function LangLayout({ children, params }: Props) {
  const lang = asLang((await params).lang);
  return (
    <div lang={lang} className={`lang-script lang-${lang} ${notoSi.variable} ${notoTa.variable} flex min-h-screen flex-col`}>
      <SiteShell lang={lang}>{children}</SiteShell>
    </div>
  );
}
