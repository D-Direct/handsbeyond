"use client";

import { site } from "@/config/site";
import { db } from "./supabase";

/**
 * Admins and agents use the same sign-in as customers, but they work in their
 * own apps. They are sent there when they sign in, and the header shows an
 * "Admin" / "Agent app" link for them on every page (an admin may also use the
 * website as a customer, e.g. for testing). The session goes to the other app
 * in the part of the address after "#" (never sent to any server) so they
 * don't have to sign in again.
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

/** "admin" or "agent" when the signed-in login works in one of the other apps. */
export async function otherAppRole(): Promise<"admin" | "agent" | null> {
  const { data: s } = await db().auth.getSession();
  const session = s.session;
  if (!session) return null;
  const { data } = await db().from("profiles").select("role").eq("id", session.user.id).maybeSingle();
  const role = (data as { role?: string } | null)?.role;
  return role === "admin" || role === "agent" ? role : null;
}

/**
 * Open the admin or agent app, already signed in. Used by the header's
 * "Admin" / "Agent app" link. Returns false if there is no session.
 */
export async function openOtherApp(role: "admin" | "agent", next?: string, replace = false): Promise<boolean> {
  const { data: s } = await db().auth.getSession();
  const session = s.session;
  if (!session) return false;
  const go = (url: string) => (replace ? window.location.replace(url) : window.location.assign(url));
  if (role === "admin") {
    const hash = new URLSearchParams({ access_token: session.access_token, refresh_token: session.refresh_token });
    go(`${site.adminUrl}/login/#${hash.toString()}`);
    return true;
  }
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
  go(`${agentAppUrl()}/#${hash.toString()}`);
  return true;
}

/**
 * Right after signing in (or on the sign-in page while signed in), send
 * admins and agents on to their app.
 * `next`: the agent app page to open, e.g. "/join/profile/" right after sign-up.
 */
export async function goToOtherAppIfNeeded(next?: string): Promise<boolean> {
  const { data: s } = await db().auth.getSession();
  if (!s.session) return false;
  // Check with the server that the sign-in is still valid. A sign-in that was
  // ended in the other app (e.g. "Log out" in the agent app) can still be
  // remembered in this browser; handing it over would make the two apps send
  // the person back and forth without end.
  const { error: userErr } = await db().auth.getUser();
  if (userErr) {
    await db().auth.signOut({ scope: "local" });
    return false;
  }
  const role = await otherAppRole();
  if (!role) return false;
  // Last guard against a loop: don't send the same tab on more than 3 times a minute.
  const key = "hb-forwards";
  const now = Date.now();
  const recent = (JSON.parse(window.sessionStorage.getItem(key) || "[]") as number[]).filter((x) => now - x < 60000);
  if (recent.length >= 3) {
    window.sessionStorage.removeItem(key);
    await db().auth.signOut({ scope: "local" });
    return false;
  }
  window.sessionStorage.setItem(key, JSON.stringify([...recent, now]));
  return openOtherApp(role, next, true);
}
