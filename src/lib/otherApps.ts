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
/** Only our own addresses may receive a session. */
const OURS = /^https:\/\/([a-z0-9-]+\.)*(handsbeyond\.com|handsbeyond\.workers\.dev)$/;

/**
 * The agent app's address. For trying a preview end to end, a link to this
 * site can name an agent app preview with ?agentapp=<address> (only our own
 * addresses are accepted); it is remembered until the browser tab closes.
 */
function agentAppUrl() {
  const fromLink = new URLSearchParams(window.location.search).get("agentapp")?.replace(/\/$/, "");
  if (fromLink && OURS.test(fromLink)) window.sessionStorage.setItem("hb-agentapp", fromLink);
  const saved = window.sessionStorage.getItem("hb-agentapp");
  return saved && OURS.test(saved) ? saved : site.agentUrl;
}

/** `next`: the agent app page to open, e.g. "/join/profile/" right after sign-up. */
export async function goToOtherAppIfNeeded(next?: string): Promise<boolean> {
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
    });
    if (next) hash.set("next", next);
    // So "Sign out" in the agent app comes back to this site (matters for previews).
    hash.set("site", window.location.origin);
    window.location.replace(`${agentAppUrl()}/#${hash.toString()}`);
    return true;
  }
  return false;
}
