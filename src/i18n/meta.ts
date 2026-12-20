import type { Metadata } from "next";
import { lp, ogLocale, type Lang } from "./config";

/**
 * Page details for Google: title, description, this page's own address and
 * the addresses of the same page in the other languages (hreflang).
 */
export function pageMeta(
  lang: Lang,
  path: string | null,
  m: { title?: string; description?: string; noindex?: boolean; absoluteTitle?: boolean },
): Metadata {
  const out: Metadata = {};
  if (m.title) out.title = m.absoluteTitle ? { absolute: m.title } : m.title;
  if (m.description) out.description = m.description;
  if (m.noindex) out.robots = { index: false, follow: false };
  if (path && !m.noindex) {
    out.alternates = {
      canonical: lp(lang, path),
      languages: { en: path, si: lp("si", path), ta: lp("ta", path), "x-default": path },
    };
    out.openGraph = { locale: ogLocale[lang], url: lp(lang, path) };
  }
  return out;
}
