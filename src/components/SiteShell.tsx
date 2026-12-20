import type { Metadata } from "next";
import { SiteHeader } from "@/components/hb/SiteHeader";
import { SiteFooter } from "@/components/hb/SiteFooter";
import { ReportModal } from "@/components/hb/ReportModal";
import { JsonLd } from "@/components/JsonLd";
import { LangProvider } from "@/i18n/client";
import { getMessages, getT } from "@/i18n/server";
import { LANG_STORAGE_KEY, ogLocale, type Lang } from "@/i18n/config";
import { site } from "@/config/site";

export function shellMetadata(lang: Lang): Metadata {
  const t = getT(lang);
  return {
    title: { default: t("app_layout.001"), template: t("app_layout.002") },
    description: t("config_site.003"),
    openGraph: { type: "website", siteName: site.name, locale: ogLocale[lang] },
  };
}

/**
 * A visitor who chose Sinhala or Tamil before and opens an English address
 * (e.g. from an old link) is taken to the same page in their language before
 * anything shows. Only their own choice counts, never the phone's settings.
 */
const rememberedLanguage = `try{var l=localStorage.getItem(${JSON.stringify(LANG_STORAGE_KEY)});if((l==="si"||l==="ta")&&!/[?&]lang=en/.test(location.search)){location.replace("/"+l+location.pathname+location.search+location.hash)}}catch(e){}`;

/** Header, footer and words for every page in one language. */
export function SiteShell({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  const t = getT(lang);
  return (
    <LangProvider lang={lang} messages={getMessages(lang)}>
      {lang === "en" && <script dangerouslySetInnerHTML={{ __html: rememberedLanguage }} />}
      {t.rich("app_layout.003", {
        a: (c) => (
          <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">
            {c}
          </a>
        ),
      })}
      <SiteHeader />
      <main id="main" className="flex-1">{children}</main>
      <SiteFooter lang={lang} />
      <ReportModal />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Organization",
          name: site.name,
          url: site.url,
          logo: `${site.url}/icon.png`,
          email: site.email,
          areaServed: { "@type": "Country", name: site.areaServed },
        }}
      />
    </LangProvider>
  );
}
