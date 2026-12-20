import { site } from "@/config/site";
import { Container, PageIntro } from "@/components/PageIntro";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { getT } from "@/i18n/server";
import { pageMeta } from "@/i18n/meta";
import type { Lang } from "@/i18n/config";

export function meta(lang: Lang) {
  const t = getT(lang);
  return pageMeta(lang, "/privacy/", { title: t("privacy.001"), description: t("privacy.002") });
}

// DRAFT: to be replaced by the lawyer-approved, PDPA-compliant notice before bookings open.
export default function Privacy({ lang }: { lang: Lang }) {
  const t = getT(lang);
  return (
    <Container className="py-8">
      <Breadcrumbs lang={lang} items={[{ name: t("privacy.003"), href: "/privacy/" }]} />
      <PageIntro title={t("privacy.001")} />
      <div className="max-w-3xl space-y-4 leading-7 text-muted">
        <p>{t("privacy.004")}</p>
        <p>{t("privacy.005", { siteName: site.name })}</p>
        <p>
          {t.rich(
            "privacy.006",
            {
              a: (c) => (
                <a href={`mailto:${site.email}`} className="text-leaf underline">
                  {c}
                </a>
              ),
            },
            { email: site.email },
          )}
        </p>
        <p className="text-sm">{t("privacy.007")}</p>
      </div>
    </Container>
  );
}
