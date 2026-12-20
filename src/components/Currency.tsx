"use client";

import { CURRENCIES, estimate, setCurrency, useCurrency, type CurrencyCode } from "@/lib/currency";
import { useAuth } from "@/lib/useAuth";

/** Small currency picker for the menu bar. Signed-in customers also have it saved to their profile. */
export function CurrencyPicker({ className = "", id = "currency" }: { className?: string; id?: string }) {
  const { currency } = useCurrency();
  const { customer } = useAuth();
  return (
    <label className={`currency-pick ${className}`} htmlFor={id}>
      <span className="sr-only">Show prices in</span>
      <select
        id={id}
        value={currency}
        title="Show prices in"
        onChange={(e) => setCurrency(e.target.value as CurrencyCode, customer ? { customerId: customer.id } : undefined)}
      >
        {CURRENCIES.map(([code, name]) => (
          <option key={code} value={code} title={name}>{code}</option>
        ))}
      </select>
    </label>
  );
}

/**
 * "(about USD 40, estimate)" after an LKR price, in the visitor's chosen
 * currency. Shows nothing while LKR is chosen or rates aren't loaded.
 */
export function PriceEstimate({ lkr, className = "", bare = false }: { lkr: number | null | undefined; className?: string; bare?: boolean }) {
  const { currency, rates } = useCurrency();
  if (lkr == null || lkr <= 0) return null;
  const e = estimate(lkr, currency, rates);
  if (!e) return null;
  return <span className={className}>{bare ? `≈ ${e}` : `(about ${e}, estimate)`}</span>;
}

/** Short note under estimated prices, with the credit the free rate service asks for. */
export function EstimateNote({ className = "" }: { className?: string }) {
  const { currency, rates } = useCurrency();
  if (currency === "LKR" || !rates?.[currency]) return null;
  return (
    <p className={className}>
      Prices in {currency} are estimates. You are charged in LKR, and your card provider&apos;s rate may differ slightly.{" "}
      <a href="https://www.exchangerate-api.com" target="_blank" rel="noreferrer" className="underline">Rates by Exchange Rate API</a>.
    </p>
  );
}
