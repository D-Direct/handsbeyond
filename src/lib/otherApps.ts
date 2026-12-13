"use client";

import { site } from "@/config/site";
import { db } from "./supabase";

/**
 * Admins and agents use the same sign-in as customers, but they work in their
 * own apps. If the person who is signed in is an admin or an agent, send them
 * to that app, passing the session in the part of the address after "#"
 * (never sent to any server) so they don't have to sign in again.
 * Returns true when it is sending them there.
 */
export async function goToOtherAppIfNeeded(): Promise<boolean> {
  const { data: s } = await db().auth.getSession();
  const session = s.session;
  if (!session) return false;
  const { data } = await db().from("profiles").select("role").eq("id", session.user.id).maybeSingle();
  const role = (data as { role?: string } | null)?.role;
  if (role === "admin") {
    const hash = new URLSearchParams({ access_token: session.access_token, refresh_token: session.refresh_token });
    window.location.replace(`${site.adminUrl}/login/#${hash.toString()}`);
    return true;
  }
  if (role === "agent") {
    // The standard Supabase sign-in hash, which the agent app reads on load.
    const hash = new URLSearchParams({
      access_token: session.access_token,
      refresh_token: session.refresh_token,
      expires_in: String(session.expires_in),
      expires_at: String(session.expires_at ?? ""),
      token_type: "bearer",
      type: "signup",
    });
    window.location.replace(`${site.agentUrl}/#${hash.toString()}`);
    return true;
  }
  return false;
}
