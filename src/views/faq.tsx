import { faqs } from "@/data/faqs";
import { Container, PageIntro } from "@/components/PageIntro";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { getT } from "@/i18n/server";
import { pageMeta } from "@/i18n/meta";
import type { Lang } from "@/i18n/config";

export function meta(lang: Lang) {
  const t = getT(lang);
  return pageMeta(lang, "/faq/", { title: t("faq.001"), description: t("faq.002") });
}

export default function Faq({ lang }: { lang: Lang }) {
  const t = getT(lang);
  const list = faqs(t);
  return (
    <Container className="py-8">
      <Breadcrumbs lang={lang} items={[{ name: t("components_hb_sitefooter.009"), href: "/faq/" }]} />
      <PageIntro title={t("faq.001")} />
      <div className="max-w-3xl divide-y divide-line rounded-2xl border border-line bg-white">
        {list.map((f) => (
          <details key={f.q} className="group px-5 py-4">
            <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between gap-4 font-semibold">
              {f.q}
              <span aria-hidden="true" className="text-leaf transition group-open:rotate-45">+</span>
            </summary>
            <p className="mt-2 leading-7 text-muted">{f.a}</p>
          </details>
        ))}
      </div>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: list.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
        }}
      />
    </Container>
  );
}
