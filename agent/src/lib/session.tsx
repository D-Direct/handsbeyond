"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase, isConfigured } from "./supabase";
import type { Agent, Profile } from "./types";

type Ctx = {
  ready: boolean;
  session: Session | null;
  profile: Profile | null;
  agent: Agent | null;
  reload: () => Promise<void>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<Ctx | null>(null);

/** Keeps track of who is logged in, their profile and their agent record. */
export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [agent, setAgent] = useState<Agent | null>(null);

  const load = useCallback(async (s: Session | null) => {
    setSession(s);
    if (!s) {
      setProfile(null);
      setAgent(null);
      setReady(true);
      return;
    }
    const [{ data: p }, { data: a }] = await Promise.all([
      supabase.from("profiles").select("id, role, display_name, phone, email, app_language").eq("id", s.user.id).maybeSingle(),
      supabase
        .from("agents")
        .select("id, profile_id, full_name, phone, photo_path, languages, status, available, rating_avg, rating_count")
        .eq("profile_id", s.user.id)
        .maybeSingle(),
    ]);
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
    supabase.auth.getSession().then(({ data }) => load(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") load(s);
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
