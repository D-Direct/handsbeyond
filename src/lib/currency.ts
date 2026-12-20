"use client";

import { useEffect, useSyncExternalStore } from "react";
import { db } from "./supabase";

/**
 * Display currency for "estimated price" (team review item 3, Dec 2026).
 * Prices are always set and charged in LKR. A visitor can pick another
 * currency in the menu bar (remembered on this device) or in My account
 * (saved to their profile); prices then also show an estimate in it.
 * Rates come from our own `exchange_rates` table, refreshed daily by the
 * database (supabase/exchange_rates.sql), so pages never wait on an outside
 * service.
 */

/** Code and the text key of its name (src/i18n/text.json). */
export const CURRENCIES = [
  ["LKR", "lib_currency.001"],
  ["USD", "lib_currency.002"],
  ["GBP", "lib_currency.003"],
  ["EUR", "lib_currency.004"],
  ["AUD", "lib_currency.005"],
  ["CAD", "lib_currency.006"],
  ["SGD", "lib_currency.007"],
  ["AED", "lib_currency.008"],
  ["SAR", "lib_currency.009"],
  ["QAR", "lib_currency.010"],
  ["KWD", "lib_currency.011"],
  ["OMR", "lib_currency.012"],
  ["KRW", "lib_currency.013"],
  ["JPY", "lib_currency.014"],
] as const;
export type CurrencyCode = (typeof CURRENCIES)[number][0];

const KEY = "hb-currency";
const RATES_KEY = "hb-fx-rates";
const RATES_MAX_AGE = 6 * 60 * 60 * 1000; // re-read our table at most every 6 hours

const isCode = (c: unknown): c is CurrencyCode => CURRENCIES.some(([k]) => k === c);

type State = { currency: CurrencyCode; rates: Record<string, number> | null };
let state: State = { currency: "LKR", rates: null };
const listeners = new Set<() => void>();
let started = false;

function emit(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

async function loadRates() {
  try {
    const cached = JSON.parse(localStorage.getItem(RATES_KEY) || "null") as { at: number; rates: Record<string, number> } | null;
    if (cached && Date.now() - cached.at < RATES_MAX_AGE) return emit({ rates: cached.rates });
  } catch {
    /* ignore a broken cache */
  }
  const { data } = await db().from("exchange_rates").select("currency, per_lkr").in("currency", CURRENCIES.map(([k]) => k));
  const rates: Record<string, number> = {};
  for (const r of (data as { currency: string; per_lkr: number }[] | null) ?? []) rates[r.currency.trim()] = Number(r.per_lkr);
  if (Object.keys(rates).length) {
    try {
      localStorage.setItem(RATES_KEY, JSON.stringify({ at: Date.now(), rates }));
    } catch {
      /* storage full or blocked: fine */
    }
  }
  emit({ rates });
}

function start() {
  if (started) return;
  started = true;
  try {
    const saved = localStorage.getItem(KEY);
    if (isCode(saved)) emit({ currency: saved });
  } catch {
    /* private mode */
  }
  loadRates();
}

/** Changes the display currency on this device (and, if `save` is given, in the customer's profile). */
export function setCurrency(c: CurrencyCode, save?: { customerId: string }) {
  emit({ currency: c });
  try {
    localStorage.setItem(KEY, c);
  } catch {
    /* private mode */
  }
  if (save) return db().from("customers").update({ preferred_currency: c === "LKR" ? null : c }).eq("id", save.customerId);
}

/** Uses the customer's saved choice on this device, e.g. after signing in. */
export function adoptSavedCurrency(saved: string | null | undefined) {
  const c = saved?.trim();
  if (isCode(c) && c !== state.currency) setCurrency(c);
}

const server: State = { currency: "LKR", rates: null };

export function useCurrency(): State {
  useEffect(start, []);
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => server,
  );
}

/** "USD 40" style estimate for an LKR amount, or null when not available. */
export function estimate(lkr: number, currency: CurrencyCode, rates: Record<string, number> | null): string | null {
  if (currency === "LKR" || !rates?.[currency]) return null;
  const v = lkr * rates[currency];
  const digits = v >= 10 ? 0 : 2;
  return `${currency} ${v.toLocaleString("en-US", { maximumFractionDigits: digits, minimumFractionDigits: 0 })}`;
}
