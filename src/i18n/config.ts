/**
 * Website languages. English stays at the normal addresses (/about/);
 * Sinhala and Tamil pages live under /si/ and /ta/ (/si/about/).
 * The words themselves are in ./text.json (see README there).
 */
export const langs = ["en", "si", "ta"] as const;
export type Lang = (typeof langs)[number];
/** Languages that get their own address prefix. */
export const prefixedLangs = ["si", "ta"] as const;

export const langNames: Record<Lang, { short: string; full: string }> = {
  en: { short: "EN", full: "English" },
  si: { short: "සිං", full: "සිංහල" },
  ta: { short: "த", full: "தமிழ்" },
};

/** Locale for dates, e.g. "20 දෙසැම්බර්". Numbers stay in normal digits. */
export const dateLocale: Record<Lang, string> = { en: "en-GB", si: "si-LK", ta: "ta-LK" };

/** Open Graph locale for link previews. */
export const ogLocale: Record<Lang, string> = { en: "en_GB", si: "si_LK", ta: "ta_LK" };

export function isLang(x: unknown): x is Lang {
  return typeof x === "string" && (langs as readonly string[]).includes(x);
}

export function asLang(x: unknown): Lang {
  return isLang(x) ? x : "en";
}

/**
 * The address of a page in a language: lp("si", "/about/") -> "/si/about/".
 * Leaves outside links, "#..." and "mailto:" alone.
 */
export function lp(lang: Lang, path: string): string {
  if (lang === "en" || !path.startsWith("/") || path.startsWith("//")) return path;
  return `/${lang}${path}`;
}

/** Split "/si/about/" into { lang: "si", path: "/about/" }. */
export function splitLangPath(pathname: string): { lang: Lang; path: string } {
  const m = pathname.match(/^\/(si|ta)(\/.*|$)/);
  if (!m) return { lang: "en", path: pathname || "/" };
  return { lang: m[1] as Lang, path: m[2] || "/" };
}

/** Where the visitor's chosen language is kept in the browser. */
export const LANG_STORAGE_KEY = "hb-lang";

/** In the browser: the language of the page being shown (from its address). */
export function pageLang(): Lang {
  return typeof window === "undefined" ? "en" : splitLangPath(window.location.pathname).lang;
}
