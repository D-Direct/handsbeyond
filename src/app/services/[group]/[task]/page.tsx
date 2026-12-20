import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { allGroups, findGroup, priceTypeExplainer, priceTypeLabel } from "@/data/services";
import { priceLabel } from "@/data/price";
import { site } from "@/config/site";
import { Container } from "@/components/PageIntro";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { BookButton, ComingSoonNote } from "@/components/BookButton";
import { SoonBadge, SoonNote } from "@/components/ComingSoon";
import { JsonLd } from "@/components/JsonLd";
import { EstimateNote, PriceEstimate } from "@/components/Currency";

export const dynamicParams = false;

type Params = { params: Promise<{ group: string; task: string }> };

export function generateStaticParams() {
  return allGroups.flatMap((g) => g.tasks.map((t) => ({ group: g.slug, task: t.slug })));
}

async function load(params: Params["params"]) {
  const { group, task } = await params;
  const g = findGroup(group);
  const t = g?.tasks.find((x) => x.slug === task);
  return g && t ? { g, t } : null;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const found = await load(params);
  if (!found) return {};
  const { g, t } = found;
  return {
    title: `${t.name} in Sri Lanka`,
    description: `${t.summary} Vetted local agents, photo proof and money held until the job is done.`,
    alternates: { canonical: `/services/${g.slug}/${t.slug}/` },
  };
}

export default async function TaskPage({ params }: Params) {
  const found = await load(params);
  if (!found) notFound();
  const { g, t } = found;
  const others = g.tasks.filter((x) => x.slug !== t.slug);
  return (
    <Container className="py-8">
      <Breadcrumbs
        items={[
          { name: "Services", href: "/services/" },
          { name: g.name, href: `/services/${g.slug}/` },
          { name: t.name, href: `/services/${g.slug}/${t.slug}/` },
        ]}
      />
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_340px]">
        <article>
          {t.comingSoon && <SoonBadge className="mb-3" />}
          <h1 className="text-3xl font-bold leading-tight sm:text-4xl">{t.name} in Sri Lanka</h1>
          <p className="mt-3 max-w-2xl text-lg leading-7 text-muted">{t.intro}</p>

          <h2 className="mt-8 text-xl font-bold">What&apos;s included</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {t.includes.map((i) => (
              <li key={i} className="flex gap-2.5 rounded-xl border border-line bg-white px-4 py-3 text-sm">
                <span aria-hidden="true" className="font-bold text-leaf">✓</span>
                {i}
              </li>
            ))}
          </ul>

          <h2 className="mt-8 text-xl font-bold">How it works</h2>
          <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-muted">
            <li>Tell us who or where, when, and anything the agent should know.</li>
            <li>We assign a vetted local agent and send you their profile.</li>
            <li>The agent shows an ID code at the door, does the job and takes proof photos.</li>
            <li>You get a report, confirm, and only then is the agent paid.</li>
          </ol>
          <p className="mt-3 text-sm">
            <Link href="/how-it-works/" className="font-semibold text-leaf hover:underline">How it works</Link>
            {" · "}
            <Link href="/trust-and-safety/" className="font-semibold text-leaf hover:underline">Trust &amp; safety</Link>
          </p>
        </article>

        <aside className="rounded-2xl border-2 border-leaf bg-white p-6 lg:sticky lg:top-6">
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-leaf">{priceTypeLabel[t.priceType]}</p>
          <p className="mt-2 font-display text-3xl font-bold">{priceLabel(t)}</p>
          {t.priceType !== "quote" && <PriceEstimate lkr={t.price} className="mt-1 block text-sm font-semibold text-muted" />}
          <p className="mt-1 text-xs text-muted">
            Sample price only{t.priceType !== "quote" ? `; a ${site.serviceFeePercent}% service fee is added and shown in your total` : ""}. Final prices are confirmed when booking opens.
          </p>
          <EstimateNote className="mt-2 text-xs text-muted" />
          <p className="mt-4 text-sm leading-6 text-muted">{priceTypeExplainer[t.priceType]}</p>
          {t.comingSoon && <SoonNote className="mt-5" />}
          <div className="mt-5">
            <BookButton task={t.slug} className="w-full" />
          </div>
          <ComingSoonNote className="mt-3" />
        </aside>
      </div>

      {others.length > 0 && (
        <section className="mt-12">
          <h2 className="text-xl font-bold">More in {g.name}</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {others.map((o) => (
              <li key={o.slug}>
                <Link href={`/services/${g.slug}/${o.slug}/`} className="inline-block rounded-full border border-line bg-white px-4 py-2 text-sm hover:border-leaf">
                  {o.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Service",
          name: t.name,
          description: t.intro,
          serviceType: g.name,
          areaServed: { "@type": "Country", name: site.areaServed },
          provider: { "@type": "Organization", name: site.name, url: site.url },
          url: `${site.url}/services/${g.slug}/${t.slug}/`,
        }}
      />
    </Container>
  );
}
