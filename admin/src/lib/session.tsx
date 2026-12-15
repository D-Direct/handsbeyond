"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { websiteUrl } from "./website";
import { supabase, isConfigured } from "./supabase";

export type Profile = { id: string; role: "customer" | "agent" | "coordinator" | "admin"; display_name: string | null; email: string | null; is_active: boolean };

type Ctx = {
  ready: boolean;
  session: Session | null;
  profile: Profile | null;
  /** True only for an active login whose role is admin. */
  isAdmin: boolean;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<Ctx | null>(null);

/** Keeps track of who is logged in and whether they are an admin. */
export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);

  const load = useCallback(async (s: Session | null) => {
    if (!s) {
      setSession(null);
      setProfile(null);
      setReady(true);
      return;
    }
    const { data } = await supabase
      .from("profiles")
      .select("id, role, display_name, email, is_active")
      .eq("id", s.user.id)
      .maybeSingle();
    setSession(s);
    setProfile((data as Profile) || null);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!isConfigured) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- nothing to load without a database
      setReady(true);
      return;
    }
    // Coming from the website's sign-in: the session is passed after "#".
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const access_token = hash.get("access_token");
    const refresh_token = hash.get("refresh_token");
    if (access_token && refresh_token) {
      window.history.replaceState(null, "", window.location.pathname);
      supabase.auth.setSession({ access_token, refresh_token }).then(({ data }) => load(data.session));
    } else {
      supabase.auth.getSession().then(({ data }) => load(data.session));
    }
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      // Deferred: database calls made inside this callback can stall the client.
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") setTimeout(() => load(s), 0);
      else if (s) setSession(s);
    });
    return () => sub.subscription.unsubscribe();
  }, [load]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    // Signed out everywhere: go to the website's sign-in (signs out there too).
    window.location.replace(`${websiteUrl}/sign-in/?signout=1`);
  }, []);

  const isAdmin = !!profile && profile.is_active && profile.role === "admin";
  const value = useMemo(() => ({ ready, session, profile, isAdmin, signOut }), [ready, session, profile, isAdmin, signOut]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const c = useContext(SessionContext);
  if (!c) throw new Error("useSession outside SessionProvider");
  return c;
}
