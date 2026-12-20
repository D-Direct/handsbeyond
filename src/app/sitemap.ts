import type { MetadataRoute } from "next";
import { allGroups } from "@/data/services";
import { site } from "@/config/site";
import { lp } from "@/i18n/config";

export const dynamic = "force-static";

/** Every public page in English, Sinhala and Tamil, each listing its other-language versions for Google. */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["/", "/services/", "/how-it-works/", "/trust-and-safety/", "/pricing/", "/faq/", "/about/", "/contact/", "/join-as-an-agent/", "/apply/", "/register-interest/", "/privacy/"];
  const groupPages = allGroups.map((g) => `/services/${g.slug}/`);
  const taskPages = allGroups.flatMap((g) => g.tasks.map((t) => `/services/${g.slug}/${t.slug}/`));
  const all = [...pages, ...groupPages, ...taskPages];
  const languages = (p: string) => ({ en: site.url + p, si: site.url + lp("si", p), ta: site.url + lp("ta", p) });
  return (["en", "si", "ta"] as const).flatMap((lang) =>
    all.map((p) => ({
      url: site.url + lp(lang, p),
      changeFrequency: "monthly" as const,
      priority: (p === "/" ? 1 : p.split("/").length > 4 ? 0.7 : 0.8) * (lang === "en" ? 1 : 0.9),
      alternates: { languages: languages(p) },
    })),
  );
}
