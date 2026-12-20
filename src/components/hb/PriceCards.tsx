"use client";

import { PriceEstimate } from "@/components/Currency";
import { useT } from "@/i18n/client";
import type { TextKey } from "@/i18n/format";

/**
 * SAMPLE prices, in LKR: 0 until the team confirms them. Visitors who pick
 * another currency in the menu bar also see an estimate (shown once a price
 * is above 0).
 */
const plans: {
  type: TextKey;
  title: TextKey;
  lkr: number;
  per?: TextKey;
  text: TextKey;
  cta: TextKey;
  featured?: boolean;
}[] = [
  {
    type: "extra_pricecards.001",
    title: "components_hb_pricecards.001",
    lkr: 0,
    text: "components_hb_pricecards.002",
    cta: "components_hb_pricecards.003",
  },
  {
    type: "extra_pricecards.002",
    title: "components_hb_pricecards.004",
    lkr: 0,
    text: "components_hb_pricecards.005",
    cta: "components_hb_pricecards.006",
    featured: true,
  },
  {
    type: "extra_pricecards.003",
    title: "components_hb_pricecards.007",
    lkr: 0,
    per: "extra_pricecards.004",
    text: "components_hb_pricecards.008",
    cta: "components_hb_pricecards.009",
  },
];

export function PriceCards() {
  const t = useT();
  return (
    <div className="price-grid">
      {plans.map((p) => (
        <div key={p.title} className={`price-card${p.featured ? " featured" : ""}`}>
          <div className="price-type">{t(p.type)}</div>
          <h3>{t(p.title)}</h3>
          <div className="price-amount">
            {t("components_hb_pricecards.010", { lkr: p.lkr.toLocaleString("en-US"), per: p.per ? t(p.per) : "" }).trim()}
          </div>
          <PriceEstimate lkr={p.lkr} bare className="price-estimate" />
          <p>{t(p.text)}</p>
          <a className={`btn ${p.featured ? "btn-primary" : "btn-outline"} btn-sm`} href="#services">
            {t(p.cta)}
          </a>
        </div>
      ))}
    </div>
  );
}
