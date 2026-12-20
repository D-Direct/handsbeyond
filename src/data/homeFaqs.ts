import type { TextKey, Translator } from "@/i18n/format";

/** Home page questions (from the approved design preview). Words are in src/i18n/text.json. */
const keys: [TextKey, TextKey][] = [
  ["data_homefaqs.001", "data_homefaqs.002"],
  ["data_homefaqs.003", "data_homefaqs.004"],
  ["data_faqs.013", "data_homefaqs.005"],
  ["data_homefaqs.006", "data_faqs.006"],
  ["data_homefaqs.007", "data_homefaqs.008"],
];

export function homeFaqs(t: Translator): { q: string; a: string }[] {
  return keys.map(([q, a]) => ({ q: t(q), a: t(a) }));
}
