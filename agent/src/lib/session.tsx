"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase, isConfigured } from "./supabase";
import type { Agent, Profile } from "./types";
import { rememberWebsite } from "./website";

type Ctx = {
  ready: boolean;
  session: Session | null;
  profile: Profile | null;
  agent: Agent | null;
  reload: () => Promise<void>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<Ctx | null>(null);

/**
 * The main website signs agents in and sends them here with the session in
 * the part of the address after "#" (never sent to any server). Save it,
 * clear it from the address, and go to the page it names (e.g. sign-up).
 */
async function takeHandover() {
  const h = new URLSearchParams(window.location.hash.slice(1));
  const access_token = h.get("access_token");
  const refresh_token = h.get("refresh_token");
  if (!access_token || !refresh_token) return;
  const next = h.get("next") || "";
  rememberWebsite(h.get("site"));
  const { error } = await supabase.auth.setSession({ access_token, refresh_token });
  if (error) {
    // The website handed over a session that has already ended (e.g. after
    // "Log out" here). Ask the website to sign out too, or the two would keep
    // sending the agent back and forth.
    window.sessionStorage.setItem("hb-handover-failed", "1");
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    return;
  }
  if (next.startsWith("/") && !next.startsWith("//") && next !== window.location.pathname) {
    // Open that page fresh; the session is already saved on this phone.
    window.location.replace(next);
    await new Promise(() => {});
  }
  window.history.replaceState(null, "", window.location.pathname + window.location.search);
}

/** Keeps track of who is logged in, their profile and their agent record. */
export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [agent, setAgent] = useState<Agent | null>(null);

  // Session, profile and agent are set together, so no screen sees a logged-in
  // user without their agent record (which would send them to sign-up).
  const load = useCallback(async (s: Session | null) => {
    if (!s) {
      setSession(null);
      setProfile(null);
      setAgent(null);
      setReady(true);
      return;
    }
    const [{ data: p }, { data: a }] = await Promise.all([
      supabase.from("profiles").select("id, role, display_name, phone, email, app_language").eq("id", s.user.id).maybeSingle(),
      supabase
        .from("agents")
        .select("id, profile_id, full_name, phone, photo_path, languages, status, available, rating_avg, rating_count, partner_id, partner_role")
        .eq("profile_id", s.user.id)
        .maybeSingle(),
    ]);
    setSession(s);
    setProfile((p as Profile) || null);
    setAgent((a as Agent) || null);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!isConfigured) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- nothing to load without a database
      setReady(true);
      return;
    }
    takeHandover().then(() => supabase.auth.getSession()).then(({ data }) => load(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      // Deferred: database calls made inside this callback can stall the client.
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") setTimeout(() => load(s), 0);
      else if (s) setSession(s);
    });
    return () => sub.subscription.unsubscribe();
  }, [load]);

  const reload = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    await load(data.session);
  }, [load]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const value = useMemo(() => ({ ready, session, profile, agent, reload, signOut }), [ready, session, profile, agent, reload, signOut]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const c = useContext(SessionContext);
  if (!c) throw new Error("useSession outside SessionProvider");
  return c;
}
