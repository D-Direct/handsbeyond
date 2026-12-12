"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { site } from "@/config/site";
import { db } from "@/lib/supabase";
import { createCustomer, useAuth } from "@/lib/useAuth";
import { nextPath } from "@/lib/nextPath";

type Mode = "signin" | "signup";

/** Friendlier wording for the messages the sign-in service sends back. */
export function authMessage(e: { message?: string } | null | undefined) {
  const m = e?.message ?? "";
  if (/invalid login credentials/i.test(m)) return "That email and password don't match. Please try again.";
  if (/already registered|already been registered|already exists/i.test(m)) return "There's already an account with this email. Please sign in instead.";
  if (/password/i.test(m) && /(least|short|weak)/i.test(m)) return "Please choose a longer password (at least 8 characters).";
  if (/rate limit|too many/i.test(m)) return "Too many attempts. Please wait a minute and try again.";
  return "Sorry, something went wrong. Please try again, or email us at " + site.email + ".";
}

/**
 * Admins use the same sign-in as customers. If the person who just signed in
 * is an admin, send them to the admin site, passing the session in the part
 * of the address after "#" (never sent to any server) so they don't have to
 * sign in again. Returns true when it is sending them there.
 */
async function goToAdminIfAdmin(): Promise<boolean> {
  const { data: s } = await db().auth.getSession();
  const session = s.session;
  if (!session) return false;
  const { data } = await db().from("profiles").select("role").eq("id", session.user.id).maybeSingle();
  if ((data as { role?: string } | null)?.role !== "admin") return false;
  const hash = new URLSearchParams({ access_token: session.access_token, refresh_token: session.refresh_token });
  window.location.replace(`${site.adminUrl}/login/#${hash.toString()}`);
  return true;
}

export function SignInForm() {
  const { ready, user } = useAuth();
  const [mode, setMode] = useState<Mode>("signin");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [forgot, setForgot] = useState(false);

  // ?mode=signup opens "Create account" first.
  useEffect(() => {
    const t = window.setTimeout(() => {
      if (new URLSearchParams(window.location.search).get("mode") === "signup") setMode("signup");
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  // Already signed in: go on.
  useEffect(() => {
    if (!ready || !user || busy) return;
    goToAdminIfAdmin().then((admin) => {
      if (!admin) window.location.replace(nextPath());
    });
  }, [ready, user, busy]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") || "").trim();
    const password = String(f.get("password") || "");
    setErr("");
    setBusy(true);
    try {
      if (mode === "signin") {
        const { error } = await db().auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const full_name = String(f.get("name") || "").trim();
        const { data, error } = await db().auth.signUp({ email, password, options: { data: { name: full_name } } });
        if (error) throw error;
        if (!data.user || !data.session) {
          // Only happens if "Confirm email" is turned on in Supabase.
          setErr("Please check your email and click the link to confirm your address, then sign in.");
          setBusy(false);
          return;
        }
        await createCustomer(data.user, {
          full_name,
          phone: String(f.get("phone") || "").trim(),
          country: String(f.get("country") || "").trim(),
        });
      }
      if (await goToAdminIfAdmin()) return;
      window.location.replace(nextPath());
    } catch (e2) {
      setErr(authMessage(e2 as { message?: string }));
      setBusy(false);
    }
  }

  async function google() {
    setErr("");
    const next = nextPath();
    const { error } = await db().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/account/?next=${encodeURIComponent(next)}` },
    });
    if (error) setErr(authMessage(error));
  }

  const signup = mode === "signup";

  return (
    <div className="form-card acct-card">
      <div className="acct-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={!signup} className={!signup ? "on" : ""} onClick={() => setMode("signin")}>
          Sign in
        </button>
        <button type="button" role="tab" aria-selected={signup} className={signup ? "on" : ""} onClick={() => setMode("signup")}>
          Create account
        </button>
      </div>

      {site.googleSignIn && (
        <>
          <button type="button" className="btn btn-outline acct-google" onClick={google}>
            <span aria-hidden="true" className="acct-g">G</span> Continue with Google
          </button>
          <p className="acct-or">
            <span>or with your email</span>
          </p>
        </>
      )}

      <form onSubmit={onSubmit} className="form-grid acct-form" key={mode}>
        {signup && (
          <div className="field full">
            <label htmlFor="name">Your full name</label>
            <input id="name" name="name" type="text" autoComplete="name" required placeholder="e.g., Kasun Perera" />
          </div>
        )}
        <div className="field full">
          <label htmlFor="email">Email address</label>
          <input id="email" name="email" type="email" autoComplete="email" required placeholder="you@example.com" />
        </div>
        <div className="field full">
          <label htmlFor="password">{signup ? "Choose a password" : "Password"}</label>
          <input id="password" name="password" type="password" autoComplete={signup ? "new-password" : "current-password"} required minLength={signup ? 8 : undefined} placeholder={signup ? "At least 8 characters" : ""} />
        </div>
        {signup && (
          <>
            <div className="field">
              <label htmlFor="phone">WhatsApp number</label>
              <input id="phone" name="phone" type="tel" autoComplete="tel" required placeholder="+65 / +44 / +61 / +1" />
            </div>
            <div className="field">
              <label htmlFor="country">Where you live now</label>
              <input id="country" name="country" type="text" autoComplete="country-name" placeholder="e.g., Singapore" />
            </div>
            <div className="field full">
              <label className="acct-check">
                <input type="checkbox" name="consent" required />
                <span>
                  I agree that {site.name} may store these details and contact me about my requests, as described in the{" "}
                  <Link href="/privacy/">privacy notice</Link>.
                </span>
              </label>
            </div>
          </>
        )}
        {err && (
          <p className="field full fp-err" role="alert">
            {err}
          </p>
        )}
        <div className="field full">
          <button className="btn btn-primary" type="submit" disabled={busy}>
            {busy ? "Please wait…" : signup ? "Create my account" : "Sign in"}
          </button>
        </div>
        {!signup && (
          <p className="field full acct-small">
            {forgot ? (
              <>
                Forgot your password? Email us at <a href={`mailto:${site.email}`}>{site.email}</a> from the address you signed up with and we&apos;ll help you reset it.
              </>
            ) : (
              <button type="button" className="acct-link" onClick={() => setForgot(true)}>
                Forgot your password?
              </button>
            )}
          </p>
        )}
      </form>
    </div>
  );
}
