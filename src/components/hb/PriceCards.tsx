"use client";

import { useState } from "react";

/** SAMPLE prices: set to 0 until the team confirms them. */
const currencies = [
  ["usd", "USD ($)"],
  ["sgd", "SGD (S$)"],
  ["gbp", "GBP (£)"],
  ["aud", "AUD (A$)"],
  ["lkr", "LKR (Rs.)"],
] as const;
type Currency = (typeof currencies)[number][0];

const plans: {
  type: string;
  title: string;
  prices: Record<Currency, string>;
  text: string;
  cta: string;
  featured?: boolean;
}[] = [
  {
    type: "Single Visit · Up to 90 mins",
    title: "Standard Errand or Check-In",
    prices: { usd: "$0", sgd: "S$0", gbp: "£0", aud: "A$0", lkr: "Rs. 0" },
    text: "Ideal for a parent welfare visit, house & garden inspection, utility bill follow-up, or grocery/pharmacy delivery.",
    cta: "Request single visit →",
  },
  {
    type: "Half-Day · Up to 4 hours",
    title: "Escort, Admin or Property Visit",
    prices: { usd: "$0", sgd: "S$0", gbp: "£0", aud: "A$0", lkr: "Rs. 0" },
    text: "Best for hospital/doctor clinic escorts, Land Registry or notary runs, construction monitoring, or deep home supervision.",
    cta: "Request half-day help →",
    featured: true,
  },
  {
    type: "Recurring · 4 Visits / Month",
    title: "Monthly Family & Home Plan",
    prices: { usd: "$0 / mo", sgd: "S$0 / mo", gbp: "£0 / mo", aud: "A$0 / mo", lkr: "Rs. 0 / mo" },
    text: "Weekly scheduled visits with a dedicated primary agent—combining parent check-ins, house airing, and routine errands.",
    cta: "Discuss monthly plan →",
  },
];

export function PriceCards() {
  const [cur, setCur] = useState<Currency>("usd");
  return (
    <>
      <div className="currency-bar">
        {currencies.map(([key, label]) => (
          <button key={key} type="button" className={`curr-btn${cur === key ? " active" : ""}`} aria-pressed={cur === key} onClick={() => setCur(key)}>
            {label}
          </button>
        ))}
      </div>
      <div className="price-grid">
        {plans.map((p) => (
          <div key={p.title} className={`price-card${p.featured ? " featured" : ""}`}>
            <div className="price-type">{p.type}</div>
            <h3>{p.title}</h3>
            <div className="price-amount">{p.prices[cur]}</div>
            <p>{p.text}</p>
            <a className={`btn ${p.featured ? "btn-primary" : "btn-outline"} btn-sm`} href="#services">
              {p.cta}
            </a>
          </div>
        ))}
      </div>
    </>
  );
}
