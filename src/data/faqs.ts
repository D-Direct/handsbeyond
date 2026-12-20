import type { TextKey, Translator } from "@/i18n/format";

/** Frequently asked questions. Shown on /faq/ and given to Google. Words are in src/i18n/text.json. */
const count = 11;

export function faqs(t: Translator): { q: string; a: string }[] {
  return Array.from({ length: count }, (_, i) => ({
    q: t(`data_faqs.${String(i * 2 + 1).padStart(3, "0")}` as TextKey),
    a: t(`data_faqs.${String(i * 2 + 2).padStart(3, "0")}` as TextKey),
  }));
}
