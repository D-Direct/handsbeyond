"use client";

import { PriceEstimate } from "@/components/Currency";

/**
 * SAMPLE prices, in LKR: 0 until the team confirms them. Visitors who pick
 * another currency in the menu bar also see an estimate (shown once a price
 * is above 0).
 */
const plans: {
  type: string;
  title: string;
  lkr: number;
  per?: string;
  text: string;
  cta: string;
  featured?: boolean;
}[] = [
  {
    type: "Single Visit · Up to 90 mins",
    title: "Standard Errand or Check-In",
    lkr: 0,
    text: "Ideal for a parent welfare visit, house & garden inspection, utility bill follow-up, or grocery/pharmacy delivery.",
    cta: "Request single visit →",
  },
  {
    type: "Half-Day · Up to 4 hours",
    title: "Escort, Admin or Property Visit",
    lkr: 0,
    text: "Best for hospital/doctor clinic escorts, Land Registry or notary runs, construction monitoring, or deep home supervision.",
    cta: "Request half-day help →",
    featured: true,
  },
  {
    type: "Recurring · 4 Visits / Month",
    title: "Monthly Family & Home Plan",
    lkr: 0,
    per: " / mo",
    text: "Weekly scheduled visits with a dedicated primary agent—combining parent check-ins, house airing, and routine errands.",
    cta: "Discuss monthly plan →",
  },
];

export function PriceCards() {
  return (
    <div className="price-grid">
      {plans.map((p) => (
        <div key={p.title} className={`price-card${p.featured ? " featured" : ""}`}>
          <div className="price-type">{p.type}</div>
          <h3>{p.title}</h3>
          <div className="price-amount">
            Rs. {p.lkr.toLocaleString("en-US")}
            {p.per}
          </div>
          <PriceEstimate lkr={p.lkr} bare className="price-estimate" />
          <p>{p.text}</p>
          <a className={`btn ${p.featured ? "btn-primary" : "btn-outline"} btn-sm`} href="#services">
            {p.cta}
          </a>
        </div>
      ))}
    </div>
  );
}
