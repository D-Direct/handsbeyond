import Link from "next/link";
import { Container, PageIntro } from "@/components/PageIntro";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { getT } from "@/i18n/server";
import { pageMeta } from "@/i18n/meta";
import type { Lang } from "@/i18n/config";

export function meta(lang: Lang) {
  const t = getT(lang);
  return pageMeta(lang, "/about/", { title: t("about.001"), description: t("about.002") });
}

export default function About({ lang }: { lang: Lang }) {
  const t = getT(lang);
  return (
    <Container className="py-8">
      <Breadcrumbs lang={lang} items={[{ name: t("about.001"), href: "/about/" }]} />
      <PageIntro title={t("about.004")}>{t("about.003")}</PageIntro>
      <div className="max-w-3xl space-y-4 text-lg leading-8 text-muted">
        <p>{t("about.005")}</p>
        <p>{t("about.006")}</p>
        <p>
          {t.rich("about.007", {
            Link: (c) => (
              <Link href={t.href("/join-as-an-agent/")} className="font-semibold text-leaf hover:underline">
                {c}
              </Link>
            ),
          })}
        </p>
      </div>
    </Container>
  );
}
