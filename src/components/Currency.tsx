"use client";

import { CURRENCIES, estimate, setCurrency, useCurrency, type CurrencyCode } from "@/lib/currency";
import { useAuth } from "@/lib/useAuth";
import { useT } from "@/i18n/client";

/** Small currency picker for the menu bar. Signed-in customers also have it saved to their profile. */
export function CurrencyPicker({ className = "", id = "currency" }: { className?: string; id?: string }) {
  const t = useT();
  const { currency } = useCurrency();
  const { customer } = useAuth();
  return (
    <label className={`currency-pick ${className}`} htmlFor={id}>
      {t.rich("components_currency.001", { span: (c) => <span className="sr-only">{c}</span> })}
      <select
        id={id}
        value={currency}
        title={t("components_currency.002")}
        onChange={(e) => setCurrency(e.target.value as CurrencyCode, customer ? { customerId: customer.id } : undefined)}
      >
        {CURRENCIES.map(([code, name]) => (
          <option key={code} value={code} title={t(name)}>
            {code}
          </option>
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
  const t = useT();
  const { currency, rates } = useCurrency();
  if (lkr == null || lkr <= 0) return null;
  const e = estimate(lkr, currency, rates);
  if (!e) return null;
  return <span className={className}>{bare ? `≈ ${e}` : t("components_currency.003", { e })}</span>;
}

/** Short note under estimated prices, with the credit the free rate service asks for. */
export function EstimateNote({ className = "" }: { className?: string }) {
  const t = useT();
  const { currency, rates } = useCurrency();
  if (currency === "LKR" || !rates?.[currency]) return null;
  return (
    <p className={className}>
      {t.rich(
        "components_currency.004",
        {
          a: (c) => (
            <a href="https://www.exchangerate-api.com" target="_blank" rel="noreferrer" className="underline">
              {c}
            </a>
          ),
        },
        { currency },
      )}
    </p>
  );
}
