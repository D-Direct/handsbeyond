import Link from "next/link";
import { allGroups, priceTypeExplainer, priceTypeLabel, type PriceType } from "@/data/services";
import { priceLabel } from "@/data/price";
import { site } from "@/config/site";
import { Container, PageIntro } from "@/components/PageIntro";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { CurrencyPicker, EstimateNote, PriceEstimate } from "@/components/Currency";
import { getT } from "@/i18n/server";
import { pageMeta } from "@/i18n/meta";
import type { Lang } from "@/i18n/config";

export function meta(lang: Lang) {
  const t = getT(lang);
  return pageMeta(lang, "/pricing/", { title: t("pricing.001"), description: t("pricing.002") });
}

const types: PriceType[] = ["fixed", "hourly", "errand", "contract", "plan", "quote"];

export default function Pricing({ lang }: { lang: Lang }) {
  const t = getT(lang);
  return (
    <Container className="py-8">
      <Breadcrumbs lang={lang} items={[{ name: t("pricing.001"), href: "/pricing/" }]} />
      <PageIntro title={t("pricing.001")}>{t.rich("pricing.003")}</PageIntro>

      <h2 className="text-2xl font-bold">{t("pricing.004")}</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {types.map((p) => (
          <section key={p} className="rounded-2xl border border-line bg-white p-5">
            <h3 className="font-semibold">{t(priceTypeLabel[p])}</h3>
            <p className="mt-1.5 text-sm leading-6 text-muted">{t(priceTypeExplainer[p])}</p>
          </section>
        ))}
      </div>
      <p className="mt-4 text-sm text-muted">{t("pricing.005", { fee: site.serviceFeePercent })}</p>

      <div className="mt-12 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">{t("pricing.006")}</h2>
        <span className="flex items-center gap-2 text-sm text-muted">
          <span aria-hidden="true">{t("components_currency.002")}</span>
          <CurrencyPicker id="currency-pricing" />
        </span>
      </div>
      <div className="mt-4 overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="bg-mint">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">{t("pricing.007")}</th>
              <th scope="col" className="px-4 py-3 font-semibold">{t("pricing.008")}</th>
              <th scope="col" className="px-4 py-3 font-semibold">{t("pricing.009")}</th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">{t("pricing.010")}</th>
            </tr>
          </thead>
          <tbody>
            {allGroups.flatMap((g) =>
              g.tasks.map((task) => (
                <tr key={task.slug} className="border-t border-line">
                  <td className="px-4 py-3">
                    <Link href={t.href(`/services/${g.slug}/${task.slug}/`)} className="font-medium text-leaf hover:underline">
                      {task.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-muted">{g.name}</td>
                  <td className="px-4 py-3 text-muted">{t(priceTypeLabel[task.priceType])}</td>
                  <td className="px-4 py-3 text-right font-semibold">
                    {priceLabel(task, t)}
                    {task.priceType !== "quote" && <PriceEstimate lkr={task.price} bare className="block text-xs font-normal text-muted" />}
                  </td>
                </tr>
              )),
            )}
          </tbody>
        </table>
      </div>
      <EstimateNote className="mt-3 text-sm text-muted" />
    </Container>
  );
}
