import Link from "next/link";
import { allGroups } from "@/data/services";
import { Container, PageIntro } from "@/components/PageIntro";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { TaskList } from "@/components/TaskList";
import { getT } from "@/i18n/server";
import { pageMeta } from "@/i18n/meta";
import type { Lang } from "@/i18n/config";

export function meta(lang: Lang) {
  const t = getT(lang);
  return pageMeta(lang, "/services/", { title: t("services.001"), description: t("services.002") });
}

export default function ServicesPage({ lang }: { lang: Lang }) {
  const t = getT(lang);
  return (
    <Container className="py-8">
      <Breadcrumbs lang={lang} items={[{ name: t("services_group_task.003"), href: "/services/" }]} />
      <PageIntro title={t("services.004")}>{t("services.003")}</PageIntro>
      <div className="grid gap-10">
        {allGroups.map((g) => (
          <section key={g.slug}>
            <h2 className="mb-3 text-2xl font-bold">
              <Link href={t.href(`/services/${g.slug}/`)} className="hover:underline">
                {g.name}
              </Link>
            </h2>
            <TaskList lang={lang} group={g} />
          </section>
        ))}
      </div>
    </Container>
  );
}
