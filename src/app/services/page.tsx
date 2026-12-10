import type { Metadata } from "next";
import Link from "next/link";
import { allGroups } from "@/data/services";
import { Container, PageIntro } from "@/components/PageIntro";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { TaskList } from "@/components/TaskList";

export const metadata: Metadata = {
  title: "All services in Sri Lanka",
  description:
    "Every task Trusted Hands agents can help with in Sri Lanka: family care, house checks, property management, errands, paperwork, transport and urgent help.",
  alternates: { canonical: "/services/" },
};

export default function ServicesPage() {
  return (
    <Container className="py-8">
      <Breadcrumbs items={[{ name: "Services", href: "/services/" }]} />
      <PageIntro title="All services">Pick a need, then a task. Prices shown are samples to show how each task is priced.</PageIntro>
      <div className="grid gap-10">
        {allGroups.map((g) => (
          <section key={g.slug}>
            <h2 className="mb-3 text-2xl font-bold">
              <Link href={`/services/${g.slug}/`} className="hover:underline">{g.name}</Link>
            </h2>
            <TaskList group={g} />
          </section>
        ))}
      </div>
    </Container>
  );
}
