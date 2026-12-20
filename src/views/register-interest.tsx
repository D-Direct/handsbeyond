import { Container, PageIntro } from "@/components/PageIntro";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { InterestForm } from "@/components/InterestForm";
import { getT } from "@/i18n/server";
import { pageMeta } from "@/i18n/meta";
import type { Lang } from "@/i18n/config";

export function meta(lang: Lang) {
  const t = getT(lang);
  return pageMeta(lang, "/register-interest/", { title: t("register_interest.001"), description: t("register_interest.002") });
}

export default function RegisterInterest({ lang }: { lang: Lang }) {
  const t = getT(lang);
  return (
    <Container className="py-8">
      <Breadcrumbs lang={lang} items={[{ name: t("register_interest.003"), href: "/register-interest/" }]} />
      <PageIntro title={t("register_interest.001")}>{t("register_interest.004")}</PageIntro>
      <div className="max-w-3xl">
        <InterestForm />
      </div>
    </Container>
  );
}
