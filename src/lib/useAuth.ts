"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { User } from "@supabase/supabase-js";
import { db } from "./supabase";
import { adoptSavedCurrency } from "./currency";
import { LANG_STORAGE_KEY, lp, splitLangPath } from "@/i18n/config";

/** The signed-in customer's row in the `customers` table. */
export type Customer = {
  id: string;
  profile_id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  country: string | null;
  marketing_consent: boolean;
  /** Display currency for estimated prices; blank = LKR. */
  preferred_currency: string | null;
};

export type AuthState = {
  /** false until we know whether someone is signed in. */
  ready: boolean;
  user: User | null;
  /** null when signed in but the customer details haven't been filled in yet (e.g. first Google sign-in). */
  customer: Customer | null;
};

let state: AuthState = { ready: false, user: null, customer: null };
const listeners = new Set<() => void>();
let started = false;

function set(next: AuthState) {
  state = next;
  listeners.forEach((l) => l());
}

async function loadCustomer(user: User | null) {
  if (!user) return set({ ready: true, user: null, customer: null });
  const { data } = await db()
    .from("customers")
    .select("id, profile_id, full_name, email, phone, country, marketing_consent, preferred_currency")
    .eq("profile_id", user.id)
    .maybeSingle();
  // Signed out (or someone else signed in) while this was loading: ignore it.
  const { data: now } = await db().auth.getSession();
  if (now.session?.user.id !== user.id) return;
  // Keep a row we just created if this read started before it was saved.
  const kept = state.customer?.profile_id === user.id ? state.customer : null;
  const customer = (data as Customer | null) ?? kept;
  if (customer?.preferred_currency) adoptSavedCurrency(customer.preferred_currency);
  set({ ready: true, user, customer });
  void adoptSavedLanguage(user.id);
}

/**
 * First sign-in on this browser: if the account saved Sinhala or Tamil,
 * remember it here and open this page in that language. A choice already
 * made in this browser wins.
 */
async function adoptSavedLanguage(userId: string) {
  try {
    if (window.localStorage.getItem(LANG_STORAGE_KEY)) return;
    const { data } = await db().from("profiles").select("app_language").eq("id", userId).maybeSingle();
    const saved = (data as { app_language?: string } | null)?.app_language;
    if (saved !== "si" && saved !== "ta") return;
    window.localStorage.setItem(LANG_STORAGE_KEY, saved);
    const { lang, path } = splitLangPath(window.location.pathname);
    if (lang !== saved) window.location.replace(lp(saved, path) + window.location.search + window.location.hash);
  } catch {
    /* private mode or offline: stay on this page */
  }
}

function start() {
  if (started) return;
  started = true;
  db().auth.onAuthStateChange((event, session) => {
    // Run outside the auth callback, as the Supabase docs advise.
    if (event === "INITIAL_SESSION" || event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") {
      setTimeout(() => loadCustomer(session?.user ?? null), 0);
    }
  });
}

/** Re-read the customer row, e.g. after saving details. */
export function refreshCustomer() {
  return loadCustomer(state.user);
}

const server: AuthState = { ready: false, user: null, customer: null };

/** Who is signed in, and their customer details. */
export function useAuth(): AuthState {
  useEffect(start, []);
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
    () => server,
  );
}

/** Create the customer row for a newly signed-up (or first-time Google) user. */
export async function createCustomer(user: User, d: { full_name: string; phone: string; country: string; marketing_consent?: boolean }) {
  const { data, error } = await db()
    .from("customers")
    .insert({
      profile_id: user.id,
      full_name: d.full_name,
      email: user.email ?? null,
      phone: d.phone || null,
      country: d.country || null,
      marketing_consent: !!d.marketing_consent,
    })
    .select("id, profile_id, full_name, email, phone, country, marketing_consent")
    .single();
  if (error) throw error;
  set({ ready: true, user, customer: data as Customer });
  return data as Customer;
}

export async function signOut() {
  await db().auth.signOut();
}
