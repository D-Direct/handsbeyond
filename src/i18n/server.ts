import text from "./text.json";
import { makeT, type Messages, type Translator } from "./format";
import type { Lang } from "./config";

type Entry = { en: string; si: string; ta: string };
const all = text as Record<string, Entry>;
const cache = new Map<Lang, Messages>();

/** All website texts in one language (English where a translation is missing). */
export function getMessages(lang: Lang): Messages {
  let m = cache.get(lang);
  if (!m) {
    m = {};
    for (const [k, e] of Object.entries(all)) m[k] = e[lang] || e.en;
    cache.set(lang, m);
  }
  return m;
}

/** Translator for server components (pages): t("key"), t.rich(...), t.href(...). */
export function getT(lang: Lang): Translator {
  return makeT(lang, getMessages(lang));
}
