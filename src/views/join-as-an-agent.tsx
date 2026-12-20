import Link from "next/link";
import { Container, PageIntro } from "@/components/PageIntro";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { InterestForm } from "@/components/InterestForm";
import { getT } from "@/i18n/server";
import { pageMeta } from "@/i18n/meta";
import type { Lang } from "@/i18n/config";
import type { TextKey } from "@/i18n/format";

export function meta(lang: Lang) {
  const t = getT(lang);
  return pageMeta(lang, "/join-as-an-agent/", { title: t("join_as_an_agent.001"), description: t("join_as_an_agent.002") });
}

const points: [TextKey, TextKey][] = [
  ["join_as_an_agent.004", "join_as_an_agent.005"],
  ["join_as_an_agent.006", "join_as_an_agent.007"],
  ["join_as_an_agent.008", "join_as_an_agent.009"],
];

export default function JoinAsAgent({ lang }: { lang: Lang }) {
  const t = getT(lang);
  return (
    <Container className="py-8">
      <Breadcrumbs lang={lang} items={[{ name: t("join_as_an_agent.001"), href: "/join-as-an-agent/" }]} />
      <PageIntro title={t("join_as_an_agent.001")}>{t("join_as_an_agent.003")}</PageIntro>
      <div className="mb-8 grid max-w-3xl gap-4 sm:grid-cols-3">
        {points.map(([h, d]) => (
          <div key={h} className="rounded-2xl border border-line bg-white p-5">
            <h2 className="font-semibold">{t(h)}</h2>
            <p className="mt-1 text-sm text-muted">{t(d)}</p>
          </div>
        ))}
      </div>
      <p className="mb-4 max-w-3xl text-sm text-muted">{t("join_as_an_agent.010")}</p>
      <div className="mb-10 max-w-3xl rounded-2xl border border-line bg-white p-5">
        <h2 className="font-semibold">{t("join_as_an_agent.012")}</h2>
        <p className="mt-1 text-sm text-muted">{t("join_as_an_agent.013")}</p>
        {t.rich("join_as_an_agent.011", {
          Link: (c) => (
            <Link
              href={t.href("/sign-in/?mode=signup&type=agent")}
              className="mt-4 inline-flex min-h-12 items-center rounded-lg bg-pine px-6 font-semibold text-white transition hover:bg-leaf"
            >
              {c}
            </Link>
          ),
        })}
      </div>
      <h2 className="mb-2 font-semibold">{t("join_as_an_agent.014")}</h2>
      <div className="max-w-3xl">
        <InterestForm role="agent" />
      </div>
    </Container>
  );
}
