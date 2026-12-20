import type { Metadata } from "next";
import Link from "next/link";
import { allGroups, priceTypeExplainer, priceTypeLabel, type PriceType } from "@/data/services";
import { priceLabel } from "@/data/price";
import { site } from "@/config/site";
import { Container, PageIntro } from "@/components/PageIntro";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { EstimateNote, PriceEstimate } from "@/components/Currency";

export const metadata: Metadata = {
  title: "Sample prices",
  description:
    "Sample prices for Hands Beyond services in Sri Lanka, and how each type of task is priced: fixed price, hourly, errands with a spending cap, regular visits and quotes.",
  alternates: { canonical: "/pricing/" },
};

const types: PriceType[] = ["fixed", "hourly", "errand", "contract", "plan", "quote"];

export default function Pricing() {
  return (
    <Container className="py-8">
      <Breadcrumbs items={[{ name: "Sample prices", href: "/pricing/" }]} />
      <PageIntro title="Sample prices">
        You always see the price, or how it is worked out, before you commit. The prices below are <strong>examples</strong> to show how each
        task is priced. Final prices are confirmed when booking opens.
      </PageIntro>

      <h2 className="text-2xl font-bold">How tasks are priced</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {types.map((t) => (
          <section key={t} className="rounded-2xl border border-line bg-white p-5">
            <h3 className="font-semibold">{priceTypeLabel[t]}</h3>
            <p className="mt-1.5 text-sm leading-6 text-muted">{priceTypeExplainer[t]}</p>
          </section>
        ))}
      </div>
      <p className="mt-4 text-sm text-muted">
        A {site.serviceFeePercent}% service fee is added and shown in the total (example rate). Tips are optional and 100% go to the agent.
      </p>

      <h2 className="mt-12 text-2xl font-bold">Sample prices by task</h2>
      <div className="mt-4 overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="bg-mint">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">Task</th>
              <th scope="col" className="px-4 py-3 font-semibold">Group</th>
              <th scope="col" className="px-4 py-3 font-semibold">How it&apos;s priced</th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">Sample price</th>
            </tr>
          </thead>
          <tbody>
            {allGroups.flatMap((g) =>
              g.tasks.map((t) => (
                <tr key={t.slug} className="border-t border-line">
                  <td className="px-4 py-3">
                    <Link href={`/services/${g.slug}/${t.slug}/`} className="font-medium text-leaf hover:underline">{t.name}</Link>
                  </td>
                  <td className="px-4 py-3 text-muted">{g.name}</td>
                  <td className="px-4 py-3 text-muted">{priceTypeLabel[t.priceType]}</td>
                  <td className="px-4 py-3 text-right font-semibold">
                    {priceLabel(t)}
                    {t.priceType !== "quote" && <PriceEstimate lkr={t.price} bare className="block text-xs font-normal text-muted" />}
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
