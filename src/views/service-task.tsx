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
import { getT } from "@/i18n/server";
import { pageMeta } from "@/i18n/meta";
import type { Lang } from "@/i18n/config";

type Params = { group: string; task: string };

export function staticParams() {
  return allGroups.flatMap((g) => g.tasks.map((t) => ({ group: g.slug, task: t.slug })));
}

function load({ group, task }: Params) {
  const g = findGroup(group);
  const t = g?.tasks.find((x) => x.slug === task);
  return g && t ? { g, t } : null;
}

export function meta(lang: Lang, params: Params) {
  const found = load(params);
  if (!found) return {};
  const { g, t } = found;
  const tr = getT(lang);
  return pageMeta(lang, `/services/${g.slug}/${t.slug}/`, {
    title: tr("services_group_task.001", { name: t.name }),
    description: tr("services_group_task.002", { summary: t.summary }),
  });
}

export default function TaskPage({ lang, params }: { lang: Lang; params: Params }) {
  const found = load(params);
  if (!found) notFound();
  const { g, t } = found;
  const tr = getT(lang);
  const others = g.tasks.filter((x) => x.slug !== t.slug);
  return (
    <Container className="py-8">
      <Breadcrumbs
        lang={lang}
        items={[
          { name: tr("services_group_task.003"), href: "/services/" },
          { name: g.name, href: `/services/${g.slug}/` },
          { name: t.name, href: `/services/${g.slug}/${t.slug}/` },
        ]}
      />
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_340px]">
        <article>
          {t.comingSoon && <SoonBadge lang={lang} className="mb-3" />}
          <h1 className="text-3xl font-bold leading-tight sm:text-4xl">{tr("services_group_task.001", { name: t.name })}</h1>
          <p className="mt-3 max-w-2xl text-lg leading-7 text-muted">{t.intro}</p>

          <h2 className="mt-8 text-xl font-bold">{tr("services_group_task.004")}</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {t.includes.map((i) => (
              <li key={i} className="flex gap-2.5 rounded-xl border border-line bg-white px-4 py-3 text-sm">
                <span aria-hidden="true" className="font-bold text-leaf">✓</span>
                {i}
              </li>
            ))}
          </ul>

          <h2 className="mt-8 text-xl font-bold">{tr("how_it_works.001")}</h2>
          <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-muted">
            <li>{tr("services_group_task.005")}</li>
            <li>{tr("services_group_task.006")}</li>
            <li>{tr("services_group_task.007")}</li>
            <li>{tr("services_group_task.008")}</li>
          </ol>
          <p className="mt-3 text-sm">
            <Link href={tr.href("/how-it-works/")} className="font-semibold text-leaf hover:underline">
              {tr("how_it_works.001")}
            </Link>
            {" · "}
            <Link href={tr.href("/trust-and-safety/")} className="font-semibold text-leaf hover:underline">
              {tr("services_group_task.009")}
            </Link>
          </p>
        </article>

        <aside className="rounded-2xl border-2 border-leaf bg-white p-6 lg:sticky lg:top-6">
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-leaf">{tr(priceTypeLabel[t.priceType])}</p>
          <p className="mt-2 font-display text-3xl font-bold">{priceLabel(t, tr)}</p>
          {t.priceType !== "quote" && <PriceEstimate lkr={t.price} className="mt-1 block text-sm font-semibold text-muted" />}
          <p className="mt-1 text-xs text-muted">
            {tr("services_group_task.010")}
            {t.priceType !== "quote" ? tr("services_group_task.011", { fee: site.serviceFeePercent }) : ""}. {tr("extra_task.final_prices")}
          </p>
          <EstimateNote className="mt-2 text-xs text-muted" />
          <p className="mt-4 text-sm leading-6 text-muted">{tr(priceTypeExplainer[t.priceType])}</p>
          {t.comingSoon && <SoonNote lang={lang} className="mt-5" />}
          <div className="mt-5">
            <BookButton lang={lang} task={t.slug} className="w-full" />
          </div>
          <ComingSoonNote lang={lang} className="mt-3" />
        </aside>
      </div>

      {others.length > 0 && (
        <section className="mt-12">
          <h2 className="text-xl font-bold">{tr("services_group_task.012", { name: g.name })}</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {others.map((o) => (
              <li key={o.slug}>
                <Link href={tr.href(`/services/${g.slug}/${o.slug}/`)} className="inline-block rounded-full border border-line bg-white px-4 py-2 text-sm hover:border-leaf">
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
          url: `${site.url}${tr.href(`/services/${g.slug}/${t.slug}/`)}`,
        }}
      />
    </Container>
  );
}
