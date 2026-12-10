import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { allGroups, findGroup } from "@/data/services";
import { Container, PageIntro } from "@/components/PageIntro";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { TaskList } from "@/components/TaskList";
import { ComingSoonNote } from "@/components/BookButton";

export const dynamicParams = false;

export function generateStaticParams() {
  return allGroups.map((g) => ({ group: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ group: string }> }): Promise<Metadata> {
  const g = findGroup((await params).group);
  if (!g) return {};
  return {
    title: `${g.name}: trusted help in Sri Lanka`,
    description: g.description,
    alternates: { canonical: `/services/${g.slug}/` },
  };
}

export default async function GroupPage({ params }: { params: Promise<{ group: string }> }) {
  const g = findGroup((await params).group);
  if (!g) notFound();
  return (
    <Container className="py-8">
      <Breadcrumbs items={[{ name: "Services", href: "/services/" }, { name: g.name, href: `/services/${g.slug}/` }]} />
      <PageIntro title={g.name}>{g.description}</PageIntro>
      <TaskList group={g} />
      <ComingSoonNote className="mt-6" />
    </Container>
  );
}
