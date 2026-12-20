import { notFound } from "next/navigation";
import { allGroups, findGroup } from "@/data/services";
import { Container, PageIntro } from "@/components/PageIntro";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { TaskList } from "@/components/TaskList";
import { ComingSoonNote } from "@/components/BookButton";
import { getT } from "@/i18n/server";
import { pageMeta } from "@/i18n/meta";
import type { Lang } from "@/i18n/config";

type Params = { group: string };

export function staticParams() {
  return allGroups.map((g) => ({ group: g.slug }));
}

export function meta(lang: Lang, params: Params) {
  const g = findGroup(params.group);
  if (!g) return {};
  return pageMeta(lang, `/services/${g.slug}/`, { title: getT(lang)("services_group.001", { name: g.name }), description: g.description });
}

export default function GroupPage({ lang, params }: { lang: Lang; params: Params }) {
  const t = getT(lang);
  const g = findGroup(params.group);
  if (!g) notFound();
  return (
    <Container className="py-8">
      <Breadcrumbs
        lang={lang}
        items={[
          { name: t("services_group_task.003"), href: "/services/" },
          { name: g.name, href: `/services/${g.slug}/` },
        ]}
      />
      <PageIntro title={g.name}>{g.description}</PageIntro>
      <TaskList lang={lang} group={g} />
      <ComingSoonNote lang={lang} className="mt-6" />
    </Container>
  );
}
