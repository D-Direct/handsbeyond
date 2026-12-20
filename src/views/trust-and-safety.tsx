import { Container, PageIntro } from "@/components/PageIntro";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { getT } from "@/i18n/server";
import { pageMeta } from "@/i18n/meta";
import type { Lang } from "@/i18n/config";
import type { TextKey } from "@/i18n/format";

export function meta(lang: Lang) {
  const t = getT(lang);
  return pageMeta(lang, "/trust-and-safety/", { title: t("services_group_task.009"), description: t("trust_and_safety.001") });
}

const items: [TextKey, TextKey][] = [
  ["home_page.009", "trust_and_safety.002"],
  ["trust_and_safety.003", "trust_and_safety.004"],
  ["trust_and_safety.005", "trust_and_safety.006"],
  ["trust_and_safety.007", "trust_and_safety.008"],
  ["trust_and_safety.009", "trust_and_safety.010"],
  ["privacy.003", "trust_and_safety.011"],
];

export default function TrustAndSafety({ lang }: { lang: Lang }) {
  const t = getT(lang);
  return (
    <Container className="py-8">
      <Breadcrumbs lang={lang} items={[{ name: t("services_group_task.009"), href: "/trust-and-safety/" }]} />
      <PageIntro title={t("services_group_task.009")}>{t("trust_and_safety.012")}</PageIntro>
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {items.map(([h, d]) => (
          <section key={h} className="rounded-2xl border border-line bg-white p-6">
            <h2 className="text-lg font-semibold">{t(h)}</h2>
            <p className="mt-2 text-sm leading-6 text-muted">{t(d)}</p>
          </section>
        ))}
      </div>
    </Container>
  );
}
