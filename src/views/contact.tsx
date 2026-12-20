import { site } from "@/config/site";
import { Container, PageIntro } from "@/components/PageIntro";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { InterestForm } from "@/components/InterestForm";
import { getT } from "@/i18n/server";
import { pageMeta } from "@/i18n/meta";
import type { Lang } from "@/i18n/config";

export function meta(lang: Lang) {
  const t = getT(lang);
  return pageMeta(lang, "/contact/", { title: t("contact.001"), description: t("contact.002") });
}

export default function Contact({ lang }: { lang: Lang }) {
  const t = getT(lang);
  return (
    <Container className="py-8">
      <Breadcrumbs lang={lang} items={[{ name: t("contact.003"), href: "/contact/" }]} />
      <PageIntro title={t("contact.001")}>
        {t.rich(
          "contact.004",
          {
            a: (c) => (
              <a href={`mailto:${site.email}`} className="font-semibold text-leaf underline">
                {c}
              </a>
            ),
          },
          { email: site.email },
        )}
      </PageIntro>
      <div className="max-w-3xl">
        <InterestForm />
      </div>
    </Container>
  );
}
