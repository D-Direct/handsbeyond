import { Container, PageIntro } from "@/components/PageIntro";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { HowItWorksSteps } from "@/components/HowItWorksSteps";
import { BookButton } from "@/components/BookButton";
import { getT } from "@/i18n/server";
import { pageMeta } from "@/i18n/meta";
import type { Lang } from "@/i18n/config";
import type { TextKey } from "@/i18n/format";

export function meta(lang: Lang) {
  const t = getT(lang);
  return pageMeta(lang, "/how-it-works/", { title: t("how_it_works.001"), description: t("how_it_works.002") });
}

const k = (n: number) => `how_it_works.${String(n).padStart(3, "0")}` as TextKey;
/** Heading key, then its points. */
const detail: [TextKey, TextKey[]][] = [
  [k(3), [k(4), k(5), k(6), k(7)]],
  [k(8), [k(9), k(10), k(11)]],
  [k(12), [k(13), k(14), k(15)]],
  [k(16), [k(17), k(18), k(19)]],
];

export default function HowItWorks({ lang }: { lang: Lang }) {
  const t = getT(lang);
  return (
    <Container className="py-8">
      <Breadcrumbs lang={lang} items={[{ name: t("how_it_works.001"), href: "/how-it-works/" }]} />
      <PageIntro title={t("how_it_works.001")}>{t("how_it_works.020")}</PageIntro>
      <HowItWorksSteps lang={lang} />
      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {detail.map(([title, points]) => (
          <section key={title} className="rounded-2xl border border-line bg-white p-6">
            <h2 className="text-xl font-bold">{t(title)}</h2>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-muted">
              {points.map((p) => (
                <li key={p}>{t(p)}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <div className="mt-10">
        <BookButton lang={lang} label={t("how_it_works.021")} />
      </div>
    </Container>
  );
}
